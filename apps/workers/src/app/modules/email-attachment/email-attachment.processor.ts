import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { FileProcessingService, FileProcessingOptions } from './file-processing.service';

@Processor(BULL_QUEUES.EMAIL_ATTACHMENTS)
export class PricelistFileQueueProcessor extends WorkerHost {
	private readonly logger = new Logger(PricelistFileQueueProcessor.name);

	constructor(private readonly fileProcessingService: FileProcessingService) {
		super();
		this.logger.log('PricelistFileQueueProcessor initialized');
	}

	@OnWorkerEvent('active')
	onActive(job: Job) {
		this.logger.log(`Job ${job.id} is now active`);
	}

	@OnWorkerEvent('completed')
	onCompleted(job: Job) {
		this.logger.log(`Job ${job.id} has completed`);
	}

	async process(
		job: Job<{
			filePath: string;
			priceListId: number;
			userId?: number;
			originalFilename?: string;
			fromAddress?: string;
		}>,
	): Promise<any> {
		this.logger.debug?.(
			`Job received id=${job.id} name=${job.name} filePath=${job.data.filePath}`,
		);

		if (job.name === BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE) {
			if (!job.data.filePath || !job.data.priceListId) {
				throw new Error('Missing required fields: filePath and priceListId');
			}
			return this.handleProcessPricelistFile(
				job.data as {
					filePath: string;
					priceListId: number;
					userId?: number;
					originalFilename?: string;
					fromAddress?: string;
				},
				job.id?.toString(),
			);
		}

		throw new Error(`Unknown job: ${job.name}`);
	}

	private async handleProcessPricelistFile(
		data: {
			filePath: string;
			priceListId: number;
			userId?: number;
			originalFilename?: string;
			fromAddress?: string;
		},
		jobId?: string,
	) {
		const source = data.userId ? 'REST API' : 'EMAIL WATCHER';
		this.logger.log(
			`Processing pricelist file: ${data.filePath} for priceList ${data.priceListId}, user ${data.userId} (source: ${source})`,
		);

		try {
			const options: FileProcessingOptions = {
				filePath: data.filePath,
				priceListId: data.priceListId,
				userId: data.userId || null,
				fromAddress: data.userId
					? `Manual upload by user ${data.userId}`
					: data.fromAddress || `Email attachment processing`,
				jobId,
			};

			const result = await this.fileProcessingService.processFile(options);

			this.logger.log(
				`Pricelist file processing completed: ${result.success ? 'SUCCESS' : 'FAILED'} - ${result.message}`,
			);

			return result;
		} catch (error) {
			this.logger.error(
				`Failed to process pricelist file ${data.filePath}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}

	// Remove noisy worker lifecycle logs; keep only failure logs
	@OnWorkerEvent('failed')
	onFailed(job: Job | undefined, err: Error): void {
		this.logger.error(
			`Worker failed job id=${job?.id} name=${job?.name}: ${err.message}`,
			err.stack,
		);
	}
}
