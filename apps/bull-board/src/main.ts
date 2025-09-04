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
	const globalPrefix = 'bull-board';
	app.setGlobalPrefix(globalPrefix);
	const port = coreConfig.portBullBoard;
	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}/queues`,
	);
}

bootstrap();
