import { Global, Module } from '@nestjs/common';
import { CoreConfig } from './env/core.config';
import { MailerConfig } from './env/mailer.config';
import { FtpConfig } from './env/ftp.config';

@Global()
@Module({
	providers: [CoreConfig, MailerConfig, FtpConfig],
	exports: [CoreConfig, MailerConfig, FtpConfig],
})
export class EnvConfigModule {}
