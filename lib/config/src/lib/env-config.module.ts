import { Global, Module } from '@nestjs/common';
import { CoreConfig } from './env/core.config';
import { MailerConfig } from './env/mailer.config';
import { FtpConfig } from './env/ftp.config';
import { Bitrix24Config } from './env/bitrix24.config';
import { WinterraAIConfig } from './env/winterra-ai.config';

@Global()
@Module({
	providers: [CoreConfig, MailerConfig, FtpConfig, Bitrix24Config, WinterraAIConfig],
	exports: [CoreConfig, MailerConfig, FtpConfig, Bitrix24Config, WinterraAIConfig],
})
export class EnvConfigModule {}
