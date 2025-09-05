import { Injectable } from '@nestjs/common';
import { IsNotEmpty } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { configValidationUtility } from '@ets/config';

@Injectable()
export class JwtConfig {
	@IsNotEmpty()
	secret: string = this.configService.get<string>('JWT_SECRET') ?? '';

	@IsNotEmpty()
	refreshTtlMin: string = this.configService.get<string>('JWT_REFRESH_TTL_MIN') ?? '';

	@IsNotEmpty()
	accessTtlMin: string = this.configService.get<string>('JWT_ACCESS_TTL_MIN') ?? '';

	constructor(private configService: ConfigService) {
		configValidationUtility.validateConfig(this);
	}
}
