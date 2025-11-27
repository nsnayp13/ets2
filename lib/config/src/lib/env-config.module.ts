import { Global, Module } from '@nestjs/common';
import { CoreConfig } from './env/core.config';
import { MailerConfig } from './env/mailer.config';
import { FtpConfig } from './env/ftp.config';
import { Bitrix24Config } from './env/bitrix24.config';
import { WinterraAIConfig } from './env/winterra-ai.config';
import { DadataConfig } from './env/dadata.config';

@Global()
@Module({
	providers: [
		CoreConfig,
		MailerConfig,
		FtpConfig,
		Bitrix24Config,
		WinterraAIConfig,
		DadataConfig,
	],
	exports: [CoreConfig, MailerConfig, FtpConfig, Bitrix24Config, WinterraAIConfig, DadataConfig],
})
export class EnvConfigModule {}
