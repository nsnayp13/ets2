import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsNotEmpty, IsString } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class WinterraAIConfig {
	@IsNotEmpty({ message: 'WINTERRA_AI_API_KEY is required' })
	@IsString()
	apiKey: string = this.configService.get<string>('WINTERRA_AI_API_KEY') ?? '';

	@IsNotEmpty({ message: 'WINTERRA_AI_API_SECRET is required' })
	@IsString()
	apiSecret: string = this.configService.get<string>('WINTERRA_AI_API_SECRET') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
