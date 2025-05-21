import {
	HttpErrorResponse,
	HttpEvent,
	HttpHandlerFn,
	HttpInterceptorFn,
	HttpRequest,
} from '@angular/common/http';
import { AuthenticationService } from '../services/authentication.service';
import { Observable, switchMap, tap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { inject, PLATFORM_ID } from '@angular/core';
import { environment } from '@environments/environment';
import { isPlatformBrowser } from '@angular/common';

export const jwtInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<any>> => {
	// Удалить код для Apollo

	const platformId = inject(PLATFORM_ID);
	const isBrowser = isPlatformBrowser(platformId);

	const refreshToken = isBrowser ? localStorage.getItem('refresh_token') : null;
	const accessToken = isBrowser ? localStorage.getItem('access_token') : null;

	const authService = inject(AuthenticationService);

	if (accessToken) {
		req = addTokenToRequest(req, accessToken);
	}

	if (req.url.includes(`${environment.apiUrl}/auth/refresh_token`)) {
		req = addTokenToRequest(req, refreshToken!);
	}

	return next(req).pipe(
		tap({
			error: error => console.error('Ошибка от сервера:', error),
		}),
		catchError(error => {
			if (error instanceof HttpErrorResponse && error.status === 401) {
				return handle401Error(req, next, authService);
			}
			return throwError(error);
		}),
	);
};

const withoutQuotes = (accessToken: string) => {
	return accessToken?.replace(/^"|"$/g, '');
};

const addTokenToRequest = (req: HttpRequest<any>, token: string): HttpRequest<any> => {
	const tokenWithoutQuotes = withoutQuotes(token); // Удаляем кавычки, если они есть

	return req.clone({
		setHeaders: {
			Authorization: `Bearer ${tokenWithoutQuotes}`,
		},
	});
};

const handle401Error = (
	req: HttpRequest<any>,
	next: HttpHandlerFn,
	authService: AuthenticationService,
): Observable<HttpEvent<any>> => {
	// Проверяем, истёк ли refresh token
	if (authService.isRefreshTokenExpired()) {
		authService.logout(); // Вызываем logout, если refresh token истёк
		return throwError(() => new Error('Refresh token expired'));
	}

	return authService.refreshToken().pipe(
		switchMap(() => {
			const newAccessToken: any = authService.getAccessToken();
			if (!newAccessToken) {
				throw new Error('No access token found');
			}
			return next(addTokenToRequest(req, newAccessToken));
		}),
		catchError(error => {
			authService.logout(); // Вызываем logout при ошибке
			return throwError(error);
		}),
	);
};
