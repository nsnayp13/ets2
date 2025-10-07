import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { PricelistFileQueueProcessor } from './pricelist-file-queue.processor';
import { SharedModule } from '../../shared/shared.module';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService } from './chatgpt-column-detector.service';
import { EmailWatcherService } from './email-watcher.service';
import { FileProcessingService } from './file-processing.service';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.EMAIL_ATTACHMENTS }),
		SharedModule,
	],
	providers: [
		PricelistFileQueueProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		EmailWatcherService,
		FileProcessingService,
	],
	exports: [
		PricelistFileQueueProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		EmailWatcherService,
		FileProcessingService,
	],
})
export class EmailAttachmentModule {}
