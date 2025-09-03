/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { TelegramModule } from './app/telegram.module';
process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const app = await NestFactory.create(TelegramModule);
	const globalPrefix = 'tg';
	app.setGlobalPrefix(globalPrefix);

	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	const port = process.env.PORT || 3021;
	await app.listen(port);
	Logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
}

bootstrap();
