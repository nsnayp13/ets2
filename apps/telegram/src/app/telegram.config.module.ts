import { Module } from '@nestjs/common';
import { TelegramConfig } from './telegram.config';

@Module({
	providers: [TelegramConfig],
	exports: [TelegramConfig],
})
export class TelegramConfigModule {}
