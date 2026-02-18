/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { CoreConfig, Environments } from '@ets/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import basicAuth from 'express-basic-auth';
import express from 'express';
import { AppModule } from './app/app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'fs';
import { GraphQLContextInterceptor } from './app/graphql-context.interceptor';
import * as path from 'path';

process.env.TZ = 'Europe/Moscow';

async function bootstrap() {
	const app = await NestFactory.create(AppModule, {
		bodyParser: true,
		rawBody: true,
	});

	const coreConfig = app.get<CoreConfig>(CoreConfig);

	// Увеличиваем лимиты для body parser до 50MB для загрузки прайслистов
	app.use(express.json({ limit: '50mb' }));
	app.use(express.urlencoded({ limit: '50mb', extended: true }));

	// Раздача статических файлов из nas/media
	const mediaPath = path.join(process.cwd(), 'nas', 'media');
	app.use('/media', express.static(mediaPath));
	Logger.log(`📁 Static files from: ${mediaPath} → /media`);

	// Раздача статических файлов из nas/uploads
	const uploadsPath = path.join(process.cwd(), 'nas', 'uploads');
	app.use('/uploads', express.static(uploadsPath));

	const allowedOrigins = [
		'https://etsgroup.ru',
		'http://localhost:5000',
		'http://localhost:4200',
		'https://api.etsgroup.ru',
		'http://192.168.77.248:5000'
	];

	app.enableCors({
		credentials: true, // ✅ Включаем credentials для cookies
		origin: allowedOrigins,
		methods: 'GET, POST, PUT, DELETE, OPTIONS',
		allowedHeaders: 'Content-Type, Authorization, Account-Id, Customer, X-GraphQL-Operation',
	});

	// app.use((req, res, next) => {
	// 	// const origin = req.headers.origin;
	// 	// if (allowedOrigins.includes(origin)) {
	// 	// 	res.header('Access-Control-Allow-Origin', origin);
	// 	// }
	//
	// 	res.header('Access-Control-Allow-Origin', '*');
	//
	// 	res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
	// 	res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
	// 	res.header('Access-Control-Allow-Credentials', 'false');
	//
	// 	// Обработка preflight запроса
	// 	if (req.method === 'OPTIONS') {
	// 		return res.status(200).end();
	// 	}
	//
	// 	next();
	// });

	const globalPrefix = 'api';
	app.setGlobalPrefix(globalPrefix, {
		exclude: ['/metrics'],
	});
	app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});

	app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

	const graphqlInterceptor = app.get(GraphQLContextInterceptor);
	app.useGlobalInterceptors(graphqlInterceptor);

	if (coreConfig.env === Environments.PRODUCTION) {
		app.use(
			// Paths you want to protect with basic auth
			'/api/swagger*',
			basicAuth({
				challenge: true,
				users: {
					sadmin: 'Idhf4374',
				},
			}),
		);
	}

	const config = new DocumentBuilder()
		.setTitle('ETS API')
		.setDescription('The cats API description')
		.setVersion('1.0')
		.addBearerAuth()
		.build();
	const document = SwaggerModule.createDocument(app, config);

	// Записываем swagger файл только в development режиме
	if (coreConfig.env !== Environments.PRODUCTION) {
		writeFileSync('./apps/common/back-swagger.json', JSON.stringify(document, null, 2));
	}

	SwaggerModule.setup('swagger', app, document, { useGlobalPrefix: true });

	const port = coreConfig.portBack;
	const host = process.env.HOST ?? 'localhost';

	await app.listen(port, host);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://${host}:${port}/${globalPrefix}`,
	);
}

bootstrap();
