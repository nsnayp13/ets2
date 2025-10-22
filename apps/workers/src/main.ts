import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import cors from 'cors';
import { CoreConfig } from '@ets/config';
import { MODULE_NAMES } from './app/enums/module-names.enum';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const enabledWorkers = parseWorkerFlags();

	const app = await NestFactory.create(AppModule.forRoot(enabledWorkers), {
		logger: ['log', 'error', 'warn', 'debug', 'verbose'], // Включаем все уровни логирования
	});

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
	console.log('🔍 Отладка переменных окружения:');
	console.log('WORKER_QUEUES:', process.env.WORKER_QUEUES);
	console.log('NODE_ENV:', process.env.NODE_ENV);
	console.log(
		'Все env:',
		Object.keys(process.env).filter(key => key.includes('WORKER')),
	);

	const envQueues = process.env.WORKER_QUEUES;
	if (envQueues) {
		const modules = envQueues.split(',').map(q => q.trim());
		const validModules = modules.filter(module => isValidModule(module));
		const invalidModules = modules.filter(module => !isValidModule(module));

		if (invalidModules.length > 0) {
			console.error(`❌ Ошибка: Неверные модули: ${invalidModules.join(', ')}`);
			console.error(`📋 Доступные модули: ${Object.values(MODULE_NAMES).join(', ')}`);
			process.exit(1);
		}

		console.log(`✅ Запускаем воркеры для модулей: ${validModules.join(', ')}`);
		return validModules;
	}

	// Если переменных окружения нет - запускаем все
	return undefined;
}

function isValidModule(moduleName: string): boolean {
	return Object.values(MODULE_NAMES).includes(moduleName as MODULE_NAMES);
}

bootstrap();
