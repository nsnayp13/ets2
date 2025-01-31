import { HttpInterceptorFn } from '@angular/common/http';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
	const refreshToken = localStorage.getItem('refresh_token');

	if (refreshToken) {
		const tokenWithoutQuotes = refreshToken?.replace(/^"|"$/g, ''); // Удаляем кавычки, если они есть

		const cloned = req.clone({
			headers: req.headers.set('Authorization', `Bearer ${tokenWithoutQuotes}`),
		});
		return next(cloned);
	}

	return next(req);
};
