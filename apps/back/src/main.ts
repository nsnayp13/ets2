/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import {Logger, ValidationPipe} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import basicAuth from "express-basic-auth";
import {AppModule} from './app/app.module';
import {DocumentBuilder, SwaggerModule} from "@nestjs/swagger";
import * as dotenv from 'dotenv';

const envFile = process.env.NODE_ENV === 'production' ? '.prod.env' : '.env';
dotenv.config({ path: envFile });

console.log('envFile', envFile);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  app.useGlobalPipes(new ValidationPipe({whitelist: true, transform: true}));

  app.use(
    // Paths you want to protect with basic auth
    "/api/swagger*",
    basicAuth({
      challenge: true,
      users: {
        sadmin: "Idhf4374",
      },
    })
  );

  console.log('process.env.PORT', process.env.PORT);
  // console.log('environment.port', environment.PORT);

  const config = new DocumentBuilder()
    .setTitle('ETS API')
    .setDescription('The cats API description')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('swagger', app, document, {useGlobalPrefix: true});

  const port = process.env.PORT || 3000;

  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}`
  );
}

bootstrap();
