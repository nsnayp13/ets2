import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, map, Observable, throwError } from 'rxjs';
import { IUser, IUserToken } from '@auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from '@app/core/services/local-storage.service';
import { JwtHelperService } from '@auth0/angular-jwt';
import { catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
	private isAuthenticated$ = new BehaviorSubject<boolean>(false);

	private readonly ACCESS_TOKEN_KEY = 'access_token';
	private readonly REFRESH_TOKEN_KEY = 'refresh_token';

	private readonly userSubject: BehaviorSubject<IUser | null> = new BehaviorSubject<IUser | null>(
		this.getUserFromLocalStorage(),
	);

	private getUserFromLocalStorage(): IUser | null {
		const userData: any = this.localStorageService.getItem('user');

		if (userData) {
			try {
				return JSON.parse(userData);
			} catch (e) {
				this.localStorageService.removeItem('user'); // Удаляем невалидные данные
			}
		}
		return null;
	}

	public user$: Observable<IUser | null> = this.userSubject.asObservable();

	private refreshTokenTimeout: any | undefined;

	private readonly headers = new HttpHeaders()
		.set('Accept', 'application/json')
		.set('Content-Type', 'application/json');

	public constructor(
		private readonly router: Router,
		private readonly http: HttpClient,
		private readonly localStorageService: LocalStorageService,
		private jwtHelper: JwtHelperService,
	) {}

	public get userValue(): IUserToken | null {
		return this.userSubject.value;
	}

	private decodeToken(token: string): IUserToken | null {
		try {
			const payload = JSON.parse(atob(token.split('.')[1]));
			return { id: payload.id, email: payload.email, exp: payload.exp };
		} catch (e) {
			console.error('Error decoding token:', e);
			return null;
		}
	}

	public login(email: string, password: string) {
		return this.http
			.post<any>(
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
						this.localStorageService.setItem(
							'user',
							JSON.stringify({
								id: tokenInfo.id,
								email: tokenInfo.email,
							}),
						);

						this.localStorageService.setItem(this.REFRESH_TOKEN_KEY, user.refreshToken);
						this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, user.accessToken);

						this.userSubject.next(tokenInfo);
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
		this.localStorageService.clear();
		this.stopRefreshTokenTimer();
		this.router.navigate(['/auth/sign-in']);
	}

	// Сохранение токенов
	public saveTokens(accessToken: string, refreshToken: string): void {
		this.localStorageService.setItem(this.ACCESS_TOKEN_KEY, accessToken);
		this.localStorageService.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
	}

	refreshToken() {
		const refreshToken = this.localStorageService.getItem(this.REFRESH_TOKEN_KEY); // Получаем refresh token

		if (!refreshToken) {
			this.logout();
			throw new Error('No refresh token found (');
		}

		return this.http.post<any>(`${environment.apiUrl}/auth/refresh_token`, {}, {}).pipe(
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

	getRefreshToken() {
		console.log(
			'getRefreshToken token old',
			this.localStorageService.getItem('REFRESH_TOKEN_KEY'),
		);

		console.log(
			'getRefreshToken token',
			this.localStorageService.getItem(this.REFRESH_TOKEN_KEY),
		);

		return this.localStorageService.getItem(this.REFRESH_TOKEN_KEY); // Получаем refresh token
	}

	getAccessToken() {
		console.log(
			'getAccessToken token old',
			this.localStorageService.getItem('ACCESS_TOKEN_KEY'),
		);

		console.log(
			'getAccessToken token',
			this.localStorageService.getItem(this.ACCESS_TOKEN_KEY),
		);

		return this.localStorageService.getItem(this.ACCESS_TOKEN_KEY); // Получаем refresh token
	}

	private startRefreshTokenTimer() {
		if (this.userValue?.exp) {
			const exp = this.userValue?.exp; // decode token
			const expires = new Date(exp ?? 0 * 1000);
			const timeout = expires.getTime() - Date.now() - 60 * 1000;

			console.log('timeout', timeout);

			this.refreshTokenTimeout = setTimeout(() => this.refreshToken().subscribe(), timeout);
		}
	}

	isRefreshTokenExpired(): any {
		const refreshToken: any = this.getRefreshToken();

		console.log(
			'Проверяем истечение срока действия - jwtHelper.isTokenExpired(refreshToken)',
			this.jwtHelper.isTokenExpired(refreshToken),
		);

		if (!refreshToken) {
			return true;
		}

		return this.jwtHelper.isTokenExpired(refreshToken); // Проверяем истечение срока действия
	}

	private stopRefreshTokenTimer() {
		clearTimeout(this.refreshTokenTimeout);
	}

	checkAuthStatus(): Promise<void> {
		return new Promise(resolve => {
			const token = this.localStorageService.getItem(this.ACCESS_TOKEN_KEY);

			this.isAuthenticated$.next(!!token);
			resolve(); // Сообщаем, что проверка завершена
		});
	}

	isLoggedIn(): Observable<boolean> {
		return this.isAuthenticated$.asObservable();
	}
}
