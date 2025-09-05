import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsBoolean, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class FtpConfig {
	@IsOptional()
	rawAddress: string | undefined = this.configService.get<string>('FTP_CALL_RECORDS_ADDRESS');

	@IsNotEmpty()
	host: string = this.configService.get<string>('FTP_HOST') ?? '127.0.0.1';

	@IsNumber()
	port: number = Number(this.configService.get<string>('FTP_PORT') ?? '21');

	@IsNotEmpty()
	user: string = this.configService.get<string>('FTP_CALL_RECORDS_LOGIN') ?? '';

	@IsNotEmpty()
	password: string = this.configService.get<string>('FTP_CALL_RECORDS_PASSWORD') ?? '';

	@IsOptional()
	@IsBoolean()
	secure: boolean | 'implicit' | undefined = undefined;

	constructor(private readonly configService: ConfigService) {
		try {
			const address = this.rawAddress || '';
			const url = new URL(/:\/\//.test(address) ? address : `ftp://${address}`);
			const parsedHost = url.hostname || undefined;
			const parsedPort = url.port ? Number(url.port) : undefined;
			const parsedSecure = url.protocol === 'ftps:' ? true : undefined;

			this.host = parsedHost ?? this.host;
			this.port = parsedPort ?? this.port;
			this.secure = parsedSecure ?? this.secure;
		} catch {
			console.error('Error parsing FTP_CALL_RECORDS_ADDRESS', this.rawAddress);
		}

		configValidationUtility.validateConfig(this);
	}
}
