import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { OfflineService } from '../services/offline.service';
import { catchError, of } from 'rxjs';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';

export const offlineInterceptor: HttpInterceptorFn = (req, next) => {
	const offlineService = inject(OfflineService);

	// Генерируем ключ для кэша на основе URL и метода
	const cacheKey = generateCacheKey(req.url, req.method, req.body);

	// Если мы в оффлайн режиме, пытаемся получить данные из кэша
	if (!offlineService.isOnline()) {
		const cachedData = offlineService.getCachedData(cacheKey);

		if (cachedData) {
			return of(
				new HttpResponse({
					body: cachedData,
					status: 200,
					statusText: 'OK (Cached)',
					headers: req.headers.set('X-Cache-Status', 'HIT'),
					url: req.url,
				}),
			);
		}

		// Если нет кэшированных данных в оффлайн режиме
		return of(
			new HttpResponse({
				body: {
					error: 'Нет соединения с сетью и нет кэшированных данных',
					offline: true,
				},
				status: 503,
				statusText: 'Service Unavailable (Offline)',
				url: req.url,
			}),
		);
	}

	// В онлайн режиме выполняем обычный запрос
	return next(req).pipe(
		catchError((error: HttpErrorResponse) => {
			// Если произошла ошибка сети, пытаемся использовать кэш
			if (error.status === 0 || error.status >= 500) {
				const cachedData = offlineService.getCachedData(cacheKey);

				if (cachedData) {
					return of(
						new HttpResponse({
							body: cachedData,
							status: 200,
							statusText: 'OK (Cached due to network error)',
							headers: req.headers.set('X-Cache-Status', 'STALE'),
							url: req.url,
						}),
					);
				}
			}

			// Если нет кэша, пробрасываем ошибку дальше
			throw error;
		}),
	);
};

/**
 * Генерирует ключ для кэширования на основе URL, метода и тела запроса
 */
function generateCacheKey(url: string, method: string, body: unknown): string {
	// Убираем протокол и хост для создания относительного ключа
	const urlPath = url.replace(/^https?:\/\/[^/]+/, '');

	// Для GET запросов используем только URL
	if (method === 'GET') {
		return `${method}:${urlPath}`;
	}

	// Для POST/PUT запросов включаем хэш тела запроса
	const bodyHash = body ? hashCode(JSON.stringify(body)) : '';
	return `${method}:${urlPath}:${bodyHash}`;
}

/**
 * Простая хэш-функция для создания уникального идентификатора
 */
function hashCode(str: string): string {
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		const char = str.charCodeAt(i);
		hash = (hash << 5) - hash + char;
		hash = hash & hash; // Преобразуем в 32-битное число
	}
	return Math.abs(hash).toString(36);
}
