import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class Bitrix24Config {
	@IsOptional()
	readonly refundIntegrationEnabled: boolean = (() => {
		const raw = this.configService.get<string>('BITRIX24_REFUND_INTEGRATION_ENABLED');
		if (raw === undefined || raw === null || raw.trim() === '') {
			return true;
		}
		const parsed = configValidationUtility.convertToBoolean(raw);
		if (parsed === null) {
			throw new Error(
				'Validation failed: BITRIX24_REFUND_INTEGRATION_ENABLED must be true/false/1/0/enabled/disabled',
			);
		}
		return parsed;
	})();

	@IsNotEmpty({ message: 'BITRIX24_DOMAIN is required for OAuth integration' })
	@IsString()
	domain: string = this.configService.get<string>('BITRIX24_DOMAIN') ?? '';

	@IsNotEmpty({ message: 'BITRIX24_CLIENT_ID is required for OAuth integration' })
	@IsString()
	clientId: string = this.configService.get<string>('BITRIX24_CLIENT_ID') ?? '';

	@IsNotEmpty({ message: 'BITRIX24_CLIENT_SECRET is required for OAuth integration' })
	@IsString()
	clientSecret: string = this.configService.get<string>('BITRIX24_CLIENT_SECRET') ?? '';

	// Токен для валидации входящих вебхуков от Битрикс24
	@IsString()
	webhookToken: string = this.configService.get<string>('BITRIX24_WEBHOOK_TOKEN') ?? '';

	// Bitrix ID постановщика/наблюдателя для задач о клиентах без покупок (из .env приходит строка)
	@IsOptional()
	@IsNumber()
	taskSupervisorBitrixId: number | null = (() => {
		const raw = this.configService.get<string>('BITRIX_TASK_SUPERVISOR_ID');
		if (raw === undefined || raw === null || raw === '') return null;
		const n = Number(raw);
		return Number.isNaN(n) ? null : n;
	})();

	@IsOptional()
	@IsString()
	refundConnectorId: string = this.configService.get<string>('BITRIX_REFUND_CONNECTOR_ID') ?? 'ets_refund_connector';

	@IsOptional()
	@IsString()
	refundOpenLineId: string = this.configService.get<string>('BITRIX_REFUND_OPEN_LINE_ID') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
