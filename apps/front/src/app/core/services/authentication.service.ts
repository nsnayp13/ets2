import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, map, Observable, throwError } from 'rxjs';
import { IUser, IUserToken } from '../../pages/auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from './local-storage.service';
import { JwtHelperService } from '@auth0/angular-jwt';
import { catchError } from 'rxjs/operators';
import { LoggerService } from './logger.service';
import { PrimarySessionFacade } from '../facades/primary-session.facade';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
	private isAuthenticated$ = new BehaviorSubject<boolean>(false);
	private isInitialized$ = new BehaviorSubject<boolean>(false);

	private readonly ACCESS_TOKEN_KEY = 'access_token';
	private readonly REFRESH_TOKEN_KEY = 'refresh_token';

	private readonly userSubject: BehaviorSubject<IUser | null> = new BehaviorSubject<IUser | null>(
		null,
	);

	private getUserFromLocalStorage(): IUser | null {
		const user = this.localStorageService.getItem<IUser>('user');
		return user ?? null;
	}

	public init(): Promise<void> {
		return new Promise(resolve => {
			const user = this.getUserFromLocalStorage();
			this.userSubject.next(user);
			this.isInitialized$.next(true);
			resolve();
		});
	}

	public user$: Observable<IUser | null> = this.userSubject.asObservable();
	public initialized$: Observable<boolean> = this.isInitialized$.asObservable();

	private refreshTokenTimeout: number | undefined;

	private readonly headers = new HttpHeaders()
		.set('Accept', 'application/json')
		.set('Content-Type', 'application/json');

	public constructor(
		private readonly router: Router,
		private readonly http: HttpClient,
		private readonly localStorageService: LocalStorageService,
		private jwtHelper: JwtHelperService,
		private loggerService: LoggerService,
		private primarySessionFacade: PrimarySessionFacade,
	) {}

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
				},
			)
			.pipe(
				map(user => {
					const tokenInfo = this.decodeToken(user.accessToken); // decode token

					if (tokenInfo?.id) {
						this.localStorageService.setItem('user', {
							id: tokenInfo.id,
							email: tokenInfo.email,
						});

						this.localStorageService.setItem(this.REFRESH_TOKEN_KEY, user.refreshToken);
						this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, user.accessToken);

						this.userSubject.next({
							id: tokenInfo.id,
							email: tokenInfo.email,
						});

						// Полный сценарий: создать primary session + инициализировать корзину/сумму через фасад
						this.primarySessionFacade.setupPrimaryUserSessionAndBasket({
							id: String(tokenInfo.id),
							email: tokenInfo.email,
							name: undefined,
						});

						// Инициализация активной корзины и суммы для основного пользователя — через фасад
						this.primarySessionFacade.initPrimaryUserBasketAndSum(String(tokenInfo.id));
					} else {
						throw 'Нет id в token';
					}

					this.startRefreshTokenTimer();

					return user;
				}),
			);
	}

	public logout() {
		this.userSubject.next(null as unknown as IUser);
		this.localStorageService.clearAuthData();
		// this.authSessionService.clearAllSessions;
		this.stopRefreshTokenTimer();
		this.router.navigate(['/auth/sign-in']);
	}

	// Сохранение токенов
	public saveTokens(accessToken: string, refreshToken: string | null | undefined): void {
		this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, accessToken);
		this.localStorageService.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
	}

	refreshToken() {
		const refreshToken = this.localStorageService.getItem(this.REFRESH_TOKEN_KEY); // Получаем refresh token

		if (!refreshToken) {
			this.logout();
			throw new Error('No refresh token found (');
		}

		return this.http.post<IUser>(`${environment.apiUrl}/auth/refresh_token`, {}, {}).pipe(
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
		return this.localStorageService.getItem(this.REFRESH_TOKEN_KEY); // Получаем refresh token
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
		const refreshToken: string | null = this.getRefreshToken();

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
