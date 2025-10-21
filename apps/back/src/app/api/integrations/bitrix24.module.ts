import { Module } from '@nestjs/common';
import { Bitrix24Controller } from './bitrix24.controller';
import { Bitrix24Service } from '../../services/bitrix24.service';
import { ServiceModule } from '@ets/service';

@Module({
	imports: [ServiceModule],
	controllers: [Bitrix24Controller],
	providers: [Bitrix24Service],
	exports: [Bitrix24Service],
})
export class Bitrix24Module {}
