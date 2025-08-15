import { collectDefaultMetrics, register } from 'prom-client';

// Включаем сбор системных метрик Node.js
collectDefaultMetrics({
	prefix: 'ets_',
	register,
});
