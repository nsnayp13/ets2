import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, map, Observable, throwError, tap, switchMap } from 'rxjs';
import { IUser, IUserToken } from '../../pages/auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from './local-storage.service';
import { JwtHelperService } from '@auth0/angular-jwt';
import { catchError } from 'rxjs/operators';
import { LoggerService } from './logger.service';
import { isPlatformBrowser } from '@angular/common';
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';
import { AccountSignalStore } from '../../shared/signal-store/account.signal-store';
import { BootstrapService } from './bootstrap.service';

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
	 * Восстанавливает авторизацию: проверяет токен и подготавливает сервис.
	 * Account, baskets и прочее — через BootstrapService.
	 * Вызывается из AppComponent при старте приложения.
	 */
	public async restoreAuth(): Promise<void> {
		// TODO УДАЛИТЬ ПОСЛЕ ПЕРЕХОДА НА НОВУЮ АДМИНКУ
		// ✅ Проверяем и подменяем старый токен из URL параметра accessTokenOld
		if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
			const urlParams = new URLSearchParams(window.location.search);
			const oldToken = urlParams.get('accessTokenOld');

			if (oldToken && oldToken.trim()) {
				this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, oldToken.trim());
				urlParams.delete('accessTokenOld');
				const newSearch = urlParams.toString();
				const newUrl =
					window.location.pathname +
					(newSearch ? '?' + newSearch : '') +
					window.location.hash;
				window.history.replaceState({}, '', newUrl);
			}
		}

		// Проверяем наличие accessToken
		const accessToken = this.getAccessToken();
		if (!accessToken) {
			this.userSubject.next(null);
			this.authRestored$.next(true);
			return;
		}

		// authRestored будет установлен после bootstrap в AppComponent
		// Здесь только помечаем, что токен есть
		this.authRestored$.next(false);
	}

	public user$: Observable<IUser | null> = this.userSubject.asObservable();
	public initialized$: Observable<boolean> = this.isInitialized$.asObservable();
	public authRestored: Observable<boolean> = this.authRestored$.asObservable();

	/** Помечает авторизацию как восстановленную (вызывается из AppComponent после bootstrap). */
	public markAuthRestored(user?: { id: number; email: string; role?: unknown }): void {
		if (user) {
			this.userSubject.next(user as IUser);
		}
		this.authRestored$.next(true);
	}

	private refreshTokenTimeout: number | undefined;

	private readonly headers = new HttpHeaders()
		.set('Accept', 'application/json')
		.set('Content-Type', 'application/json');

	private router = inject(Router);
	private http = inject(HttpClient);
	private localStorageService = inject(LocalStorageService);
	private jwtHelper = inject(JwtHelperService);
	private loggerService = inject(LoggerService);
	private platformId = inject(PLATFORM_ID);
	private userStore = inject(UserSignalStore, { optional: true });
	private accountStore = inject(AccountSignalStore, { optional: true });
	private bootstrapService = inject(BootstrapService);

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
					withCredentials: true,
				},
			)
			.pipe(
				switchMap(async user => {
					const tokenInfo = this.decodeToken(user.accessToken);

					if (!tokenInfo?.id) {
						throw 'Нет id в token';
					}

					// Сохраняем accessToken
					this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, user.accessToken);

					// userSubject для обратной совместимости
					this.userSubject.next({
						id: tokenInfo.id,
						email: tokenInfo.email,
					});

					// Полная инициализация: profile → account → baskets → ready
					const profile = await this.bootstrapService.bootstrap();
					if (profile) {
						this.userSubject.next({
							id: profile.accountId,
							email: profile.email,
							role: profile.role as unknown as IUser['role'],
						});
					}

					this.authRestored$.next(true);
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
		this.bootstrapService.ready.set(false);
		// BasketStore очистится при следующем bootstrap

		// this.authSessionService.clearAllSessions;
		this.stopRefreshTokenTimer();
		this.router.navigate(['/layout/auth/sign-in']);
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
