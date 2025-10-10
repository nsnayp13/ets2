// import { configModule, BULL_QUEUES, EnvConfigModule, CoreConfig } from '@ets/config';
// import { DatabaseConfig, DataBaseModule } from '@ets/db-config';
// import { Module } from '@nestjs/common';
// import { BullModule } from '@nestjs/bullmq';
// import { ServiceModule } from '@ets/service';
// import { MikroOrmModule } from '@mikro-orm/nestjs';
// import { PostgreSqlDriver } from '@mikro-orm/postgresql';
// import { HttpModule } from '@nestjs/axios';
// import { ScheduleModule } from '@nestjs/schedule';
// import { OneSProcessor } from './1c.processor';
// // import { OutboxCronService } from './outbox.cron.service';
// import { OneSDocumentsProcessor } from './1c-documents.processor';
//
// @Module({
// 	imports: [
// 		configModule,
// 		EnvConfigModule,
// 		ServiceModule,
// 		HttpModule,
// 		ScheduleModule.forRoot(),
// 		MikroOrmModule.forRootAsync({
// 			driver: PostgreSqlDriver,
// 			imports: [DataBaseModule],
// 			inject: [DatabaseConfig],
// 			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
// 		}),
//
// 		BullModule.forRootAsync({
// 			imports: [EnvConfigModule],
// 			inject: [CoreConfig],
// 			useFactory: (coreConfig: CoreConfig) => ({
// 				connection: {
// 					host: coreConfig.redisHost,
// 					port: coreConfig.redisPort,
// 					password: coreConfig.redisPassword,
// 					username: coreConfig.redisUsername,
// 					maxRetriesPerRequest: null,
// 					retryStrategy: (times: number) => Math.min(times * 500, 10000),
// 					enableReadyCheck: true,
// 					reconnectOnError: (err: Error) => {
// 						const message = err.message.toLowerCase();
// 						return (
// 							message.includes('read only') ||
// 							message.includes('econnreset') ||
// 							message.includes('socket closed')
// 						);
// 					},
// 				},
// 			}),
// 		}),
// 		BullModule.registerQueue({
// 			name: BULL_QUEUES.ONE_S,
// 			defaultJobOptions: {
// 				removeOnComplete: 150,
// 				removeOnFail: 100,
// 				attempts: 5,
// 				backoff: {
// 					type: 'exponential',
// 					delay: 30000,
// 				},
// 			},
// 		}),
// 		BullModule.registerQueue({
// 			name: BULL_QUEUES.ONE_S_OFFERS_PROCESSING,
// 			defaultJobOptions: {
// 				removeOnComplete: 100,
// 				removeOnFail: 100,
// 				attempts: 5,
// 				backoff: {
// 					type: 'exponential',
// 					delay: 30000,
// 				},
// 			},
// 		}),
// 	],
// 	controllers: [],
// 	providers: [OneSProcessor, OneSDocumentsProcessor],
// })
// export class AppModule {}
