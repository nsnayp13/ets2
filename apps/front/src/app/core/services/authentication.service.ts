import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, map, Observable, throwError, tap, firstValueFrom, switchMap } from 'rxjs';
import { IUser, IUserToken } from '../../pages/auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from './local-storage.service';
import { JwtHelperService } from '@auth0/angular-jwt';
import { catchError } from 'rxjs/operators';
import { LoggerService } from './logger.service';
import { PrimarySessionFacade } from '../facades/primary-session.facade';
import { isPlatformBrowser } from '@angular/common';
import { ProfileGraphqlService } from '../../shared/graphql/profile/profile.graphql';
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';
import { AccountSignalStore } from '../../shared/signal-store/account.signal-store';
import { LocalStorageSyncService } from './local-storage-sync.service';
import { Theme } from '../../shared/enums/theme.enum';
import { ProfileModel } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
	private isAuthenticated$ = new BehaviorSubject<boolean>(false);
	private isInitialized$ = new BehaviorSubject<boolean>(false);
	/** Emits true when restoreAuth() has finished (user loaded or confirmed absent). Guard must wait for this. */
	private authRestored$ = new BehaviorSubject<boolean>(false);

	private readonly ACCESS_TOKEN_KEY = 'access_token';
	private readonly REFRESH_TOKEN_KEY = 'refresh_token';

	private readonly userSubject: BehaviorSubject<IUser | null> = new BehaviorSubject<IUser | null>(
		null,
	);

	private getUserFromLocalStorage(): IUser | null {
		const user = this.localStorageService.getItem<IUser>('user');
		return user ?? null;
	}

	/**
	 * Инициализация сервиса - только устанавливает флаг инициализации.
	 * Восстановление авторизации происходит в AppComponent через restoreAuth().
	 */
	public init(): Promise<void> {
		// Просто устанавливаем флаг инициализации
		// Восстановление авторизации будет происходить в AppComponent
		this.isInitialized$.next(true);
		return Promise.resolve();
	}

	/**
	 * Восстанавливает авторизацию через getProfile и AccountDetail если есть accessToken.
	 * Вызывается из AppComponent при старте приложения.
	 * Если токенов нет - никаких запросов не происходит.
	 */
	public async restoreAuth(): Promise<void> {
		// TODO УДАЛИТЬ ПОСЛЕ ПЕРЕХОДА НА НОВУЮ АДМИНКУ
		// ✅ Проверяем и подменяем старый токен из URL параметра accessTokenOld
		if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
			const urlParams = new URLSearchParams(window.location.search);
			const oldToken = urlParams.get('accessTokenOld');

			if (oldToken && oldToken.trim()) {
				// Сохраняем старый токен в localStorage как access_token
				this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, oldToken.trim());

				// Удаляем параметр из URL для безопасности
				urlParams.delete('accessTokenOld');
				const newSearch = urlParams.toString();
				const newUrl =
					window.location.pathname +
					(newSearch ? '?' + newSearch : '') +
					window.location.hash;

				window.history.replaceState({}, '', newUrl);
			}
		}

		// Проверяем наличие accessToken - getProfile должен вызываться всегда если есть токен
		const accessToken = this.getAccessToken();
		if (!accessToken) {
			// Нет токена - пользователь не авторизован, никаких запросов не делаем
			this.userSubject.next(null);
			this.authRestored$.next(true);
			return;
		}

		// Проверяем наличие зависимостей
		if (!this.profileService || !this.userStore || !this.accountStore) {
			this.loggerService.warn('Зависимости для восстановления авторизации не доступны');
			this.userSubject.next(null);
			this.authRestored$.next(true);
			return;
		}

		// Проверяем наличие sid в URL
		const hasSidInUrl =
			isPlatformBrowser(this.platformId) &&
			typeof window !== 'undefined' &&
			window.location.hash.includes('sid=');

		// Есть токен - всегда вызываем getProfile (независимо от наличия sid)
		try {
			// 1. Запрашиваем profile (там роль) - ВСЕГДА если есть accessToken
			const profileResult = (await firstValueFrom(this.profileService.getProfile())) as {
				data?: { profile?: ProfileModel };
			};
			const profile = profileResult.data?.profile;

			if (!profile) {
				// Нет профиля - токен невалидный или пользователь удален
				this.userSubject.next(null);
				this.authRestored$.next(true);
				return;
			}

			// Сохраняем user в store
			this.userStore.setUserFromProfile(profile);

			// 2. Восстанавливаем AccountDetail:
			// ВСЕГДА загружаем accountDetail через запрос, даже если есть данные в localStorage
			if (hasSidInUrl) {
				// Если есть sid - восстанавливаем тему purple (визуальный индикатор входа под клиентом)
				if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
					try {
						// Используем LocalStorageSyncService если доступен через опциональную инъекцию
						if (this.localStorageSyncService) {
							this.localStorageSyncService.setTheme(Theme.purple);
						} else {
							// Fallback: устанавливаем тему напрямую
							document.body.classList.add('purple');
							this.localStorageService.setItem('theme', Theme.purple);
						}
					} catch (error) {
						// Если не удалось установить тему - продолжаем
						this.loggerService.warn(
							'Не удалось установить тему purple при восстановлении sid',
							error,
						);
					}
				}

				// Если есть sid - получаем userId из сессии и загружаем accountDetail через API
				const sidMatch = window.location.hash.match(/sid=([^&]+)/);
				const sid = sidMatch?.[1];
				if (sid) {
					// Получаем id из сессии
					const sessionRaw = localStorage.getItem(`session_${sid}`);
					if (sessionRaw) {
						try {
							const session = JSON.parse(sessionRaw);
							const userId = session?.user?.id;
							if (userId && this.accountStore && this.profileService) {
								// ВСЕГДА загружаем accountDetail через API для актуальности данных
								try {
									const accountDetailResult = await firstValueFrom(
										this.profileService.getAccountDetailByUserId(
											Number(userId),
										),
									);
									if (accountDetailResult) {
										this.accountStore.setAccountDetail(accountDetailResult);
										// Сохраняем в localStorage для будущего использования (fallback)
										localStorage.setItem(
											`accountDetail_${sid}`,
											JSON.stringify(accountDetailResult),
										);
										// accountDetail установлен - теперь можно загружать корзины
										// BasketStore через effect() отследит изменение и загрузит корзины
									}
								} catch (error) {
									this.loggerService.warn(
										'Не удалось загрузить accountDetail для sid',
										error,
									);
									// Fallback: пытаемся восстановить из localStorage если запрос не удался
									const accountDetailRaw = localStorage.getItem(
										`accountDetail_${sid}`,
									);
									if (accountDetailRaw) {
										try {
											const accountDetail = JSON.parse(accountDetailRaw);
											this.accountStore.setAccountDetail(accountDetail);
										} catch (parseError) {
											this.loggerService.warn(
												'Ошибка при восстановлении accountDetail из localStorage',
												parseError,
											);
										}
									}
								}
							}
						} catch (error) {
							this.loggerService.warn(
								'Ошибка при чтении сессии из localStorage',
								error,
							);
						}
					}
				}
			} else {
				// Если нет sid - получаем accountDetail по profile.accountId
				if (profile.accountId && this.accountStore && this.profileService) {
					try {
						const accountDetailResult = await firstValueFrom(
							this.profileService.getAccountDetailByUserId(profile.accountId),
						);
						if (accountDetailResult) {
							this.accountStore.setAccountDetail(accountDetailResult);
							// accountDetail установлен - теперь можно загружать корзины
							// BasketStore через effect() отследит изменение и загрузит корзины
						}
					} catch (error) {
						this.loggerService.warn('Не удалось загрузить accountDetail', error);
						// Продолжаем даже если accountDetail не загрузился
					}
				}
			}

			// Обновляем userSubject для обратной совместимости
			// RoleFront нужно преобразовать в Role для обратной совместимости
			this.userSubject.next({
				id: profile.accountId,
				email: profile.email,
				role: profile.role as unknown as IUser['role'],
			});
			this.authRestored$.next(true);
		} catch (error) {
			// Ошибка при восстановлении - возможно токен истек или сервер вернул ошибку без сообщения
			const errorMessage = error instanceof Error ? error.message : String(error);

			// Если ошибка "Error message not found" - это обычно означает проблему с авторизацией
			if (
				errorMessage.includes('Error message not found') ||
				errorMessage.includes('ApolloError')
			) {
				this.loggerService.warn(
					'Ошибка при восстановлении авторизации: сервер вернул ошибку без сообщения. Возможно, токен невалидный.',
					error,
				);
			} else {
				this.loggerService.error('Ошибка при восстановлении авторизации', error);
			}

			// Очищаем токен и пользователя при любой ошибке восстановления
			this.userSubject.next(null);
			this.authRestored$.next(true);
		}
	}

	public user$: Observable<IUser | null> = this.userSubject.asObservable();
	public initialized$: Observable<boolean> = this.isInitialized$.asObservable();
	public authRestored: Observable<boolean> = this.authRestored$.asObservable();

	private refreshTokenTimeout: number | undefined;

	private readonly headers = new HttpHeaders()
		.set('Accept', 'application/json')
		.set('Content-Type', 'application/json');

	private router = inject(Router);
	private http = inject(HttpClient);
	private localStorageService = inject(LocalStorageService);
	private jwtHelper = inject(JwtHelperService);
	private loggerService = inject(LoggerService);
	private primarySessionFacade = inject(PrimarySessionFacade);
	private platformId = inject(PLATFORM_ID);
	private profileService = inject(ProfileGraphqlService, { optional: true });
	private userStore = inject(UserSignalStore, { optional: true });
	private accountStore = inject(AccountSignalStore, { optional: true });
	private localStorageSyncService = inject(LocalStorageSyncService, { optional: true });

	public get userValue(): IUserToken | null {
		return this.userSubject.value;
	}

	private decodeToken(token: string | undefined): IUserToken | null {
		if (!token) {
			return null;
		}
		try {
			const payload = JSON.parse(atob(token.split('.')[1]));
			return { id: payload.id, email: payload.email, exp: payload.exp };
		} catch (e) {
			this.loggerService.error('Error decoding token:', e);
			return null;
		}
	}

	private getRefreshTokenFromCookies(): string | null {
		if (!isPlatformBrowser(this.platformId)) {
			return null;
		}

		const cookies = document.cookie.split(';');
		for (const cookie of cookies) {
			const [name, value] = cookie.trim().split('=');
			if (name === 'refresh_token') {
				return decodeURIComponent(value);
			}
		}
		return null;
	}

	public login(email: string, password: string) {
		return this.http
			.post<IUser>(
				`${environment.apiUrl}/auth/signin`,
				{ email, password },
				{
					headers: this.headers,
					observe: 'body',
					responseType: 'json',
					reportProgress: true,
					withCredentials: true, // ✅ Включаем cookies для аутентификации
				},
			)
			.pipe(
				switchMap(async user => {
					const tokenInfo = this.decodeToken(user.accessToken); // decode token

					if (!tokenInfo?.id) {
						throw 'Нет id в token';
					}

					// Сохраняем accessToken (refresh_token в cookies)
					this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, user.accessToken);

					// Обновляем userSubject для обратной совместимости
					this.userSubject.next({
						id: tokenInfo.id,
						email: tokenInfo.email,
					});

					// Загружаем profile и accountDetail через stores (если доступны)
					if (this.profileService && this.userStore && this.accountStore) {
						try {
							// Запрашиваем profile
							const profileResult = (await firstValueFrom(
								this.profileService.getProfile(),
							)) as { data?: { profile?: ProfileModel } };
							const profile = profileResult.data?.profile;

							if (profile) {
								// Сохраняем user в store
								this.userStore.setUserFromProfile(profile);

								// Запрашиваем accountDetail
								if (profile.accountId) {
									try {
										const accountDetailResult = await firstValueFrom(
											this.profileService.getAccountDetailByUserId(
												profile.accountId,
											),
										);
										if (accountDetailResult) {
											this.accountStore.setAccountDetail(accountDetailResult);
										}
									} catch (error) {
										this.loggerService.warn(
											'Не удалось загрузить accountDetail при логине',
											error,
										);
									}
								}
							}
						} catch (error) {
							this.loggerService.warn(
								'Не удалось загрузить profile при логине',
								error,
							);
						}
					}

					// Полный сценарий: создать primary session + инициализировать корзину/сумму через фасад
					this.primarySessionFacade.setupPrimaryUserSessionAndBasket({
						id: String(tokenInfo.id),
						email: tokenInfo.email,
						name: undefined,
					});

					// Инициализация активной корзины и суммы для основного пользователя — через фасад
					this.primarySessionFacade.initPrimaryUserBasketAndSum(String(tokenInfo.id));

					this.startRefreshTokenTimer();

					return user;
				}),
			);
	}

	public logout() {
		this.userSubject.next(null as unknown as IUser);
		this.localStorageService.clearAuthData();

		// Очищаем stores
		if (this.userStore) {
			this.userStore.clearUser();
		}
		if (this.accountStore) {
			this.accountStore.clearAccount();
		}

		// this.authSessionService.clearAllSessions;
		this.stopRefreshTokenTimer();
		this.router.navigate(['/auth/sign-in']);
	}

	// Выход через бэкенд (удаление cookies на сервере)
	public logoutCookies() {
		return this.http
			.post<void>(
				`${environment.apiUrl}/auth/logout`,
				{},
				{
					headers: this.headers,
					observe: 'body',
					responseType: 'json',
					reportProgress: true,
					withCredentials: true,
				},
			)
			.pipe(
				tap(() => {
					this.loggerService.info('Logout cookies request succeeded');
				}),
				catchError(error => {
					this.loggerService.error('Logout cookies request failed', error);
					return throwError(() => error);
				}),
			);
	}

	// Регистрация
	public signup(payload: { email: string; phone: string; departmentId: number }) {
		return this.http.post<void>(`${environment.apiUrl}/auth/signup`, payload, {
			headers: this.headers,
			observe: 'body',
			responseType: 'json',
			reportProgress: true,
			withCredentials: true,
		});
	}

	// Запрос на восстановление пароля
	public requestPasswordChange(loginOrEmail: string) {
		return this.http.post(
			`${environment.apiUrl}/auth/request-password-change`,
			{ email: loginOrEmail },
			{
				headers: this.headers,
				observe: 'body',
				responseType: 'json',
				reportProgress: true,
				withCredentials: true,
			},
		);
	}

	// Подтверждение кода и вход
	public confirmPasswordChange(loginOrEmail: string, code: string) {
		// Бекенд возвращает void и присылает новый пароль на email
		return this.http.post<void>(
			`${environment.apiUrl}/auth/confirm-password-change`,
			{ email: loginOrEmail, code },
			{
				headers: this.headers,
				observe: 'body',
				responseType: 'json',
				reportProgress: true,
				withCredentials: true,
			},
		);
	}

	// Сохранение токенов
	public saveTokens(accessToken: string, _refreshToken: string | null | undefined): void {
		this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, accessToken);
		// refresh_token теперь хранится в cookies, не сохраняем в localStorage
	}

	refreshToken() {
		const refreshToken = this.getRefreshTokenFromCookies(); // Получаем refresh token из cookies

		if (!refreshToken) {
			this.logout();
			throw new Error('No refresh token found in cookies');
		}

		return this.http
			.post<IUser>(
				`${environment.apiUrl}/auth/refresh_token`,
				{},
				{
					withCredentials: true, // ✅ Включаем cookies для refresh token
				},
			)
			.pipe(
				map(user => {
					this.userSubject.next(user);

					if (!user.accessToken) {
						throw new Error('No access token found');
					}

					this.saveTokens(user.accessToken, user.refreshToken);
					this.startRefreshTokenTimer();

					return user;
				}),
				catchError(error => {
					this.logout();
					return throwError(error);
				}),
			);
	}

	getRefreshToken(): string | null {
		return this.getRefreshTokenFromCookies(); // Получаем refresh token из cookies
	}

	getAccessToken(): string | null {
		return this.localStorageService.getItem(this.ACCESS_TOKEN_KEY); // Получаем refresh token
	}

	private startRefreshTokenTimer() {
		if (this.userValue?.exp) {
			const exp = this.userValue?.exp;
			const expires = new Date(exp ?? 0 * 1000);
			const timeout = expires.getTime() - Date.now() - 60 * 1000;

			this.refreshTokenTimeout = setTimeout(
				() => this.refreshToken().subscribe(),
				timeout,
			) as unknown as number;
		}
	}

	isRefreshTokenExpired(): boolean {
		const refreshToken: string | null = this.getRefreshTokenFromCookies();

		// если нет токена
		if (!refreshToken) {
			return true;
		}

		return this.jwtHelper.isTokenExpired(refreshToken); // Проверяем истечение срока действия
	}

	private stopRefreshTokenTimer() {
		clearTimeout(this.refreshTokenTimeout);
	}

	async checkAuthStatus(): Promise<boolean> {
		return new Promise(resolve => {
			const token = this.localStorageService.getItem(this.ACCESS_TOKEN_KEY);
			const isAuth = !!token;
			this.isAuthenticated$.next(isAuth);
			resolve(isAuth);
		});
	}

	isLoggedIn(): Observable<boolean> {
		return this.isAuthenticated$.asObservable();
	}
}
