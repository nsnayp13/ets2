import {
	HttpErrorResponse,
	HttpEvent,
	HttpHandlerFn,
	HttpInterceptorFn,
	HttpRequest,
} from '@angular/common/http';
import { AuthenticationService } from '@app/core/services/authentication.service';
import { Observable, switchMap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { inject } from '@angular/core';
import { environment } from '@environments/environment';

export const jwtInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<any>> => {
	const refreshToken = localStorage.getItem('refresh_token');
	const accessToken = localStorage.getItem('access_token');
	const authService = inject(AuthenticationService);

	if (accessToken) {
		req = addTokenToRequest(req, accessToken);
	}

	if (req.url.includes(`${environment.apiUrl}/auth/refresh_token`)) {
		req = addTokenToRequest(req, refreshToken!);
	}

	return next(req).pipe(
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
