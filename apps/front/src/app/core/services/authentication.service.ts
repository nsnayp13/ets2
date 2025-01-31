import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { IUser, IUserToken } from '@auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from '@app/core/services/local-storage.service';
import { ProfileService } from '@app/core/services/user-profile.service';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
	private readonly userSubject: BehaviorSubject<IUser | null> = new BehaviorSubject<IUser | null>(
		this.getUserFromLocalStorage(),
	);

	private getUserFromLocalStorage(): IUser | null {
		const userData: any = this.localStorageService.getItem('user');

		if (userData) {
			try {
				return JSON.parse(userData);
			} catch (e) {
				console.error('Error parsing user data from localStorage:', e);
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

	private readonly params = new HttpParams({ fromString: `ReturnUrl=${environment.apiUrl}` }).set(
		'ReturnUrl',
		environment.apiUrl,
	);

	public constructor(
		private readonly router: Router,
		private readonly http: HttpClient,
		private readonly localStorageService: LocalStorageService,
		private profileService: ProfileService,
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
					params: this.params,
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

						this.localStorageService.setItem('refresh_token', user.refreshToken);
						this.localStorageService.setItem('access_token', user.accessToken);

						this.userSubject.next(tokenInfo);
						this.profileService.add(tokenInfo);
					} else {
						throw 'Нет id в token';
					}

					this.startRefreshTokenTimer();

					return user;
				}),
			);
	}

	public enterUnderFriendlyAccount(userId: number, returnUrl: string) {
		console.log('userId returnUrl', userId, returnUrl);
	}

	public logout() {
		// remove user from local storage to log user out
		localStorage.removeItem('user');
		this.userSubject.next(null as unknown as IUser);
		this.localStorageService.clear();
		this.stopRefreshTokenTimer();
		this.profileService.clearCache(); // Очищаем кэш профиля
		this.router.navigate(['/auth/sign-in']);
	}

	refreshToken() {
		const refreshToken = localStorage.getItem('refresh_token'); // Получаем refresh token
		// const accessToken = localStorage.getItem('access_token'); // Получаем refresh token

		if (!refreshToken) {
			throw new Error('No refresh token found');
		}

		// const tokenWithoutQuotes = refreshToken?.replace(/^"|"$/g, ''); // Удаляем кавычки, если они есть
		//
		// const headers = new HttpHeaders({
		// 	Authorization: `Bearer ${'Жопа'}`, // Передаем refresh token в заголовке
		// });

		// console.log('обновление refreshToken:', headers);

		return this.http.post<any>(`${environment.apiUrl}/auth/refresh_token`, {}, {}).pipe(
			map(user => {
				this.userSubject.next(user);
				console.log('user.refreshToken', user.refreshToken);
				// this.localStorageService.setItem('refresh_token', user.refreshToken);
				this.startRefreshTokenTimer();

				return user;
			}),
		);
	}

	private startRefreshTokenTimer() {
		const exp = this.userValue?.exp; // decode token

		const expires = new Date(exp ?? 0 * 1000);
		// const timeout = expires.getTime() - Date.now() - 60 * 1000;
		const timeout = 5000;

		this.refreshTokenTimeout = setTimeout(() => this.refreshToken().subscribe(), timeout);
	}

	private stopRefreshTokenTimer() {
		console.log('stopRefreshTokenTimer', this.refreshTokenTimeout);

		clearTimeout(this.refreshTokenTimeout);
	}
}
