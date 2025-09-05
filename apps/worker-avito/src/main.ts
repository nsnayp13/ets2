import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CoreConfig } from '@ets/config';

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
	const globalPrefix = 'worker-avito';
	app.setGlobalPrefix(globalPrefix);

	const port = coreConfig.portWorkerAvito;

	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	const port = process.env.PORT || 3023;
	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

bootstrap();
