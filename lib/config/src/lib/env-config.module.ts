import { Module } from '@nestjs/common';
import { CoreConfig } from './env/core.config';
import { MailerConfig } from './env/mailer.config';

@Module({
	providers: [CoreConfig, MailerConfig],
	exports: [CoreConfig, MailerConfig],
})
export class EnvConfigModule {}
