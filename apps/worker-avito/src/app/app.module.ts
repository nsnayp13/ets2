import { configModule, BULL_QUEUES, EnvConfigModule, CoreConfig } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { ServiceModule } from '@ets/service';
import { AvitoProcessor } from './avito.processor';
import { ScheduleModule } from '@nestjs/schedule';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

@Module({
	imports: [
		configModule,
		EnvConfigModule,
		ServiceModule,
		MikroOrmModule.forRootAsync({
			driver: PostgreSqlDriver,
			imports: [DataBaseModule],
			inject: [DatabaseConfig],
			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
		}),
		ScheduleModule.forRoot(),
		BullModule.forRootAsync({
			imports: [EnvConfigModule],
			inject: [CoreConfig],
			useFactory: (coreConfig: CoreConfig) => ({
				connection: {
					host: coreConfig.redisHost,
					port: coreConfig.redisPort,
					password: coreConfig.redisPassword,
					username: coreConfig.redisUsername,
				},
			}),
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.AVITO,
		}),
	],
	controllers: [],
	providers: [AvitoProcessor],
})
export class AppModule {}
