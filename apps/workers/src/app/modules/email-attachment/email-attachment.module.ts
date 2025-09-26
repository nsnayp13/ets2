import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { EmailAttachmentProcessor } from './email-attachment.processor';
import { SharedModule } from '../../shared/shared.module';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService } from './chatgpt-column-detector.service';
import { EmailWatcherService } from './email-watcher.service';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.EMAIL_ATTACHMENTS }),
		SharedModule,
	],
	providers: [
		EmailAttachmentProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		EmailWatcherService,
	],
	exports: [
		EmailAttachmentProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		EmailWatcherService,
	],
})
export class EmailAttachmentModule {}
