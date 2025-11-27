import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsNotEmpty, IsString } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class DadataConfig {
	@IsNotEmpty({ message: 'DADATA_BASE_URL is required for dadata API integration' })
	@IsString()
	baseUrl: string = this.configService.get<string>('DADATA_BASE_URL') ?? '';

	@IsNotEmpty({ message: 'DADATA_TOKEN is required for dadata API integration' })
	@IsString()
	token: string = this.configService.get<string>('DADATA_TOKEN') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
