/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { TelegramModule } from './app/telegram.module';
import { CoreConfig } from '@ets/config';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const app = await NestFactory.create(TelegramModule);

	const coreConfig = app.get(CoreConfig);
	const globalPrefix = 'tg';
	app.setGlobalPrefix(globalPrefix);
	const port = coreConfig.portTelegram;

	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

bootstrap();
