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

	// Раздача статических файлов из FOLDER_NAS/media и /uploads
	// FOLDER_NAS может быть:
	// - Относительным (nas) - для локальной разработки
	// - Абсолютным (/mnt/nas) - для Kubernetes с PersistentVolume
	// В Kubernetes volume должен быть смонтирован в путь, указанный в FOLDER_NAS
	// Пример deployment:
	//   volumeMounts:
	//     - name: nas-storage
	//       mountPath: /mnt/nas
	//   volumes:
	//     - name: nas-storage
	//       persistentVolumeClaim:
	//         claimName: nas-pvc
	const baseFolder = coreConfig.folderNas;
	const baseDir = path.isAbsolute(baseFolder)
		? baseFolder
		: path.resolve(process.cwd(), baseFolder);

	const mediaPath = path.join(baseDir, 'media');
	const uploadsPath = path.join(baseDir, 'uploads');

	// Проверяем существование директорий и раздаем статику
	try {
		const fs = await import('fs/promises');
		await fs.access(mediaPath).catch(() => {
			Logger.warn(
				`⚠️  Media directory not found: ${mediaPath}. Static files will not be served.`,
			);
		});
		await fs.access(uploadsPath).catch(() => {
			Logger.warn(
				`⚠️  Uploads directory not found: ${uploadsPath}. Static files will not be served.`,
			);
		});
	} catch (error) {
		Logger.warn(`⚠️  Could not check directories: ${(error as Error).message}`);
	}

	app.use(
		'/media',
		express.static(mediaPath, {
			maxAge: '1d', // Кэширование на 1 день
			etag: true,
			lastModified: true,
		}),
	);
	Logger.log(`📁 Static files from: ${mediaPath} → /media`);

	app.use(
		'/uploads',
		express.static(uploadsPath, {
			maxAge: '1d',
			etag: true,
			lastModified: true,
		}),
	);
	Logger.log(`📁 Static files from: ${uploadsPath} → /uploads`);

	const allowedOrigins = [
		'https://etsgroup.ru',
		'http://localhost:5000',
		'http://localhost:4200',
		'https://api.etsgroup.ru',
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

	await app.listen(port);
	Logger.log(
		`🚀 ${coreConfig.env} Application is running on: http://localhost:${port}/${globalPrefix}`,
	);
}

bootstrap();
