import { Injectable, NestMiddleware, Inject } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { Counter, Histogram } from 'prom-client';

@Injectable()
export class PrometheusMiddleware implements NestMiddleware {
	private readonly httpRequestsTotal: Counter<string>;
	private readonly httpRequestDuration: Histogram<string>;

	constructor(
		@Inject('HTTP_REQUESTS_TOTAL') private readonly httpRequestsTotalMetric: Counter<string>,
		@Inject('HTTP_REQUEST_DURATION')
		private readonly httpRequestDurationMetric: Histogram<string>,
	) {
		this.httpRequestsTotal = httpRequestsTotalMetric;
		this.httpRequestDuration = httpRequestDurationMetric;
	}

	use(req: Request, res: Response, next: NextFunction) {
		const start = Date.now();

		// Перехватываем завершение запроса
		res.on('finish', () => {
			const duration = (Date.now() - start) / 1000; // в секундах
			const method = req.method;
			const path = this.normalizePath(req.path);
			const status = res.statusCode.toString();

			// Увеличиваем счетчик запросов
			this.httpRequestsTotal.labels(method, path, status).inc();

			// Записываем время выполнения
			this.httpRequestDuration.labels(method, path, status).observe(duration);
		});

		next();
	}

	private normalizePath(path: string): string {
		// Нормализуем пути для группировки похожих эндпоинтов
		// Например: /api/users/123 -> /api/users/:id
		return path
			.replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:uuid')
			.replace(/\/[0-9]+/g, '/:id')
			.replace(/\/[0-9a-f]{24}/gi, '/:objectId'); // MongoDB ObjectId
	}
}
