import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { IUser } from '@auth/models/user';
import { environment } from '@environments/environment';
import { LocalStorageService } from '@app/core/services/local-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
	// private readonly userSubject: BehaviorSubject<IUser> = new BehaviorSubject<IUser>(
	// 	JSON.parse(this.localStorageService.getItem('user')!),
	// );

	private readonly userSubject: BehaviorSubject<IUser> = new BehaviorSubject<IUser>({
		email: 'grut',
	});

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
	) {
		console.log("getItem('user')", this.localStorageService.getItem('user'));
	}

	public get userValue(): IUser {
		return this.userSubject.value;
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
					console.log('user', user);

					// store user details and jwt token in local storage to keep user logged in between page refreshes
					const jwtToken = JSON.parse(atob(user.accessToken.split('.')[1]));

					localStorage.setItem(
						'user',
						JSON.stringify({
							id: jwtToken.id,
							email: jwtToken.email,
						}),
					);

					console.log('item', localStorage.getItem('user'));

					this.userSubject.next(user);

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
		this.router.navigate(['/auth/signin']);
	}

	refreshToken() {
		return this.http
			.post<any>(`${environment.apiUrl}/auth/refresh_token`, {}, { withCredentials: true })
			.pipe(
				map(user => {
					this.userSubject.next(user);
					this.startRefreshTokenTimer();

					return user;
				}),
			);
	}

	private startRefreshTokenTimer() {
		const jwtToken = JSON.parse(atob(this.userValue.jwtToken!.split('.')[1]));
		const expires = new Date(jwtToken.exp * 1000);
		const timeout = expires.getTime() - Date.now() - 60 * 1000;

		this.refreshTokenTimeout = setTimeout(() => this.refreshToken().subscribe(), timeout);
		console.log('startRefreshTokenTimer', this.refreshTokenTimeout);
	}

	private stopRefreshTokenTimer() {
		console.log('stopRefreshTokenTimer', this.refreshTokenTimeout);

		clearTimeout(this.refreshTokenTimeout);
	}
}
