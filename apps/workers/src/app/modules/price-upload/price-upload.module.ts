import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { PricelistFileQueueProcessor } from './pricelist-file-queue.processor';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService } from './chatgpt-column-detector.service';
import { EmailWatcherService } from './email-watcher.service';
import { FileProcessingService } from './file-processing.service';
import { PricelistAutoloadForceFetchService } from './pricelist-autoload-force-fetch.service';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.PRICELIST_UPLOADS })],
	providers: [
		PricelistFileQueueProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		EmailWatcherService,
		PricelistAutoloadForceFetchService,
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
export class PriceUploadModule {}
