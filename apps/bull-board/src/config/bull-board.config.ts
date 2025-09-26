import { Injectable } from '@nestjs/common';
import { IsNotEmpty } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { configValidationUtility } from '@ets/config';

@Injectable()
export class BullBoardConfig {
	@IsNotEmpty()
	bullBoardUser: string = this.configService.get<string>('BULL_BOARD_LOGIN') ?? '';

	@IsNotEmpty()
	bullBoardPassword: string = this.configService.get<string>('BULL_BOARD_PASSWORD') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
