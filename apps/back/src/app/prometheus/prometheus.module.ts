import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { PrometheusMiddleware } from './prometheus.middleware';
import { httpRequestsTotal, httpRequestDuration } from './metrics.definition';
import './system-metrics';

@Module({
	controllers: [MetricsController],
	providers: [
		{
			provide: 'HTTP_REQUESTS_TOTAL',
			useValue: httpRequestsTotal,
		},
		{
			provide: 'HTTP_REQUEST_DURATION',
			useValue: httpRequestDuration,
		},
		PrometheusMiddleware,
	],
	exports: [
		PrometheusMiddleware,
		{
			provide: 'HTTP_REQUESTS_TOTAL',
			useValue: httpRequestsTotal,
		},
		{
			provide: 'HTTP_REQUEST_DURATION',
			useValue: httpRequestDuration,
		},
	],
})
export class PrometheusModule {}
