/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { CoreConfig } from '@ets/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import cors from 'cors';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);

	const coreConfig = app.get<CoreConfig>(CoreConfig);

	app.use(
		cors({
			credentials: true,
			origin: '*',
		}),
	);
	const globalPrefix = 'worker-1c';
	app.setGlobalPrefix(globalPrefix);

	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	const port = coreConfig.portWorker1c;
	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

bootstrap();
