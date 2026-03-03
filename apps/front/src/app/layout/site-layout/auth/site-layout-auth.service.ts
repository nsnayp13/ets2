import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '@environments/environment';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { AuthStore } from '../../stores/auth.store';

const ACCESS_TOKEN_KEY = 'access_token';

export interface SignInResponse {
	accessToken: string;
}

/**
 * Упрощённый сервис авторизации для site-layout.
 * После логина только сохраняет accessToken в localStorage и делает редирект.
 * Cookies (refresh_token) устанавливает бэкенд автоматически.
 */
@Injectable({ providedIn: 'root' })
export class SiteLayoutAuthService {
	private readonly http = inject(HttpClient);
	private readonly router = inject(Router);
	private readonly localStorage = inject(LocalStorageService);
	private readonly authStore = inject(AuthStore);

	private readonly headers = new HttpHeaders()
		.set('Accept', 'application/json')
		.set('Content-Type', 'application/json');

	/**
	 * Логин: POST signin → сохранить accessToken → редирект.
	 */
	login(email: string, password: string, returnUrl?: string | null): Observable<SignInResponse> {
		return this.http
			.post<SignInResponse>(
				`${environment.apiUrl}/auth/signin`,
				{ email, password },
				{
					headers: this.headers,
					withCredentials: true,
				},
			)
			.pipe(
				tap(user => {
					if (user?.accessToken) {
						this.localStorage.setItem(ACCESS_TOKEN_KEY, user.accessToken);
						this.authStore.reinitAfterLogin(); // чтобы guard при редиректе подхватил токен
						const safeUrl =
							returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')
								? returnUrl
								: '/layout/main';
						this.router.navigateByUrl(safeUrl);
					}
				}),
			);
	}

	/**
	 * Регистрация.
	 */
	signup(payload: {
		email: string;
		phone: string;
		departmentId: number;
	}): Observable<void> {
		return this.http.post<void>(`${environment.apiUrl}/auth/signup`, payload, {
			headers: this.headers,
			withCredentials: true,
		});
	}

	/**
	 * Запрос на восстановление пароля.
	 */
	requestPasswordChange(email: string): Observable<void> {
		return this.http.post<void>(
			`${environment.apiUrl}/auth/request-password-change`,
			{ email },
			{
				headers: this.headers,
				withCredentials: true,
			},
		);
	}

	/**
	 * Подтверждение кода и сброс пароля. Пароль высылается на email.
	 */
	confirmPasswordChange(email: string, code: string): Observable<void> {
		return this.http.post<void>(
			`${environment.apiUrl}/auth/confirm-password-change`,
			{ email, code },
			{
				headers: this.headers,
				withCredentials: true,
			},
		);
	}
}
