import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { CronService } from './cron.service';
import { EmailWatcherService } from './email-watcher.service';
import { ChatGptColumnDetectorService } from './chatgpt-column-detector.service';
import { ServiceModule } from '@ets/service';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.LOYALTY }),
		BullModule.registerQueue({ name: BULL_QUEUES.OZON }),
		BullModule.registerQueue({ name: BULL_QUEUES.EMAIL_ATTACHMENTS }),
	],
	providers: [CronService, EmailWatcherService, ChatGptColumnDetectorService],
	exports: [CronService, EmailWatcherService, ChatGptColumnDetectorService],
})
export class SharedModule {}
