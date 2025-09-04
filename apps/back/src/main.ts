/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { CoreConfig } from '@ets/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import basicAuth from 'express-basic-auth';
import { AppModule } from './app/app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { writeFileSync } from 'fs';
import { GraphQLContextInterceptor } from './app/graphql-context.interceptor';

process.env.TZ = 'Europe/Moscow';

const envFile = process.env.NODE_ENV === 'production' ? '.prod.env' : '.env';
dotenv.config({ path: envFile });

console.log('envFile', envFile);

async function bootstrap() {
	const app = await NestFactory.create(AppModule);

	const coreConfig = app.get<CoreConfig>(CoreConfig);

	const allowedOrigins = [
		'https://etsgroup.ru',
		'http://localhost:5000',
		'http://localhost:4200',
		'https://api.etsgroup.ru',
	];

	app.enableCors({
		credentials: false,
		origin: allowedOrigins,
		methods: 'GET, POST, PUT, DELETE, OPTIONS',
		allowedHeaders: 'Content-Type, Authorization, Account-Id, Customer',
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

	app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

	const graphqlInterceptor = app.get(GraphQLContextInterceptor);
	app.useGlobalInterceptors(graphqlInterceptor);

	if (process.env.NODE_ENV === 'production') {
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

	console.log('process.env.PORT', coreConfig.portBack);

	const config = new DocumentBuilder()
		.setTitle('ETS API')
		.setDescription('The cats API description')
		.setVersion('1.0')
		.addBearerAuth()
		.build();
	const document = SwaggerModule.createDocument(app, config);

	// Записываем swagger файл только в development режиме
	if (process.env.NODE_ENV !== 'production') {
		writeFileSync('./apps/common/back-swagger.json', JSON.stringify(document, null, 2));
	}

	SwaggerModule.setup('swagger', app, document, { useGlobalPrefix: true });

	const port = coreConfig.portBack;

	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

bootstrap();
