import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { HttpModule } from '@nestjs/axios';
import { BULL_QUEUES } from '@ets/config';
import { ClientAnalysProcessor } from './client-analys.processor';
import { ServiceModule } from '@ets/service';
import * as https from 'https';

@Module({
	imports: [
		ServiceModule,
		HttpModule.register({
			httpsAgent: new https.Agent({
				rejectUnauthorized: false, // Игнорируем ошибки SSL сертификата для внутренних сервисов
			}),
			timeout: 120000,
		}),
		BullModule.registerQueue({ name: BULL_QUEUES.CLIENT_ANALYS }),
	],
	providers: [ClientAnalysProcessor],
	exports: [ClientAnalysProcessor],
})
export class ClientAnalysModule {}
