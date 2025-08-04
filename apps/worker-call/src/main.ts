/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app/app.module';
import cors from 'cors';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	app.use(
		cors({
			credentials: true,
			origin: '*',
		}),
	);
	const globalPrefix = 'worker-call';
	app.setGlobalPrefix(globalPrefix);
	const port = process.env.PORT || 3031;
	await app.listen(port);
	Logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
}

bootstrap();
