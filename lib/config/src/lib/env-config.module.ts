import { Global, Module } from '@nestjs/common';
import { CoreConfig } from './env/core.config';
import { MailerConfig } from './env/mailer.config';
import { FtpConfig } from './env/ftp.config';
import { Bitrix24Config } from './env/bitrix24.config';

@Global()
@Module({
	providers: [CoreConfig, MailerConfig, FtpConfig, Bitrix24Config],
	exports: [CoreConfig, MailerConfig, FtpConfig, Bitrix24Config],
})
export class EnvConfigModule {}
