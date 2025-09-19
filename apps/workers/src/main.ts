import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app/app.module';
import cors from 'cors';
import { BULL_QUEUES, CoreConfig } from '@ets/config';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const enabledWorkers = parseWorkerFlags();

	const app = await NestFactory.create(AppModule.forRoot(enabledWorkers));

	const coreConfig = app.get<CoreConfig>(CoreConfig);

	app.use(
		cors({
			credentials: true,
			origin: '*',
		}),
	);
	const globalPrefix = 'workers';
	app.setGlobalPrefix(globalPrefix);

	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	const port = coreConfig.portWorkers;
	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

function parseWorkerFlags(): string[] | undefined {
	// Сначала проверяем переменные окружения
	const envQueues = process.env.WORKER_QUEUES;
	if (envQueues) {
		const queues = envQueues.split(',').map(q => q.trim());
		const validQueues = queues.filter(queue => isValidQueue(queue));
		const invalidQueues = queues.filter(queue => !isValidQueue(queue));

		if (invalidQueues.length > 0) {
			console.error(`❌ Ошибка: Неверные очереди: ${invalidQueues.join(', ')}`);
			console.error(`📋 Доступные очереди: ${Object.values(BULL_QUEUES).join(', ')}`);
			process.exit(1);
		}

		console.log(`✅ Запускаем воркеры для очередей: ${validQueues.join(', ')}`);
		return validQueues;
	}

	// Если переменных окружения нет - запускаем все
	return undefined;
}

function isValidQueue(queueName: string): boolean {
	return Object.values(BULL_QUEUES).includes(queueName as BULL_QUEUES);
}

bootstrap();
