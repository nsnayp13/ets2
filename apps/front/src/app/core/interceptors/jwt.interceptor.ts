import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '@environments/environment';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
	const refreshToken = localStorage.getItem('refresh_token');
	const accessToken = localStorage.getItem('access_token');

	console.log('req', req.url.includes('/auth/refresh_token'));

	// if (req.url.includes(`${environment.apiUrl}/auth/refresh_token`)) {
	if (req.url.includes(`${environment.apiUrl}/auth/refresh_token`)) {
		console.log('req обновление токена', req.url);

		if (refreshToken) {
			const tokenWithoutQuotes = refreshToken.replace(/^"|"$/g, ''); // Удаляем кавычки, если они есть
			const cloned = req.clone({
				// headers: req.headers.set('Refresh-Token', `Bearer ${tokenWithoutQuotes}`),
				headers: req.headers.set('Authorization', `Bearer ${tokenWithoutQuotes}`),
			});
			return next(cloned);
		}
	}

	if (accessToken) {
		const tokenWithoutQuotes = accessToken?.replace(/^"|"$/g, ''); // Удаляем кавычки, если они есть

		const cloned = req.clone({
			headers: req.headers.set('Authorization', `Bearer ${tokenWithoutQuotes}`),
		});
		return next(cloned);
	}

	return next(req);
};
