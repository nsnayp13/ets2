import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES, CoreConfig } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { Logger } from '@nestjs/common';
import { FileProcessingService, FileProcessingOptions } from './file-processing.service';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { PriceListUploadEntity, PriceListUploadStatus, PriceListEntity } from '@ets/service';
import {
	basename as pathBasename,
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
} from 'path';

@Processor(BULL_QUEUES.PRICELIST_UPLOADS)
export class PricelistFileQueueProcessor extends WorkerHost {
	private readonly logger = new Logger(PricelistFileQueueProcessor.name);

	constructor(
		private readonly fileProcessingService: FileProcessingService,
		private readonly em: EntityManager,
		private readonly coreConfig: CoreConfig,
		@InjectQueue(BULL_QUEUES.PRICELIST_UPLOADS) private readonly queue: Queue,
	) {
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

	async process(job: Job): Promise<any> {
		console.log(`\n\x1b[44m\x1b[37m\x1b[1m ⚡ PROCESSOR: Job received \x1b[0m`);
		console.log(`\x1b[44m\x1b[37m\x1b[1m    Job ID: ${job.id} \x1b[0m`);
		console.log(`\x1b[44m\x1b[37m\x1b[1m    Job Name: ${job.name} \x1b[0m`);
		console.log(`\x1b[44m\x1b[37m\x1b[1m    Job Data: ${JSON.stringify(job.data)} \x1b[0m\n`);

		if (job.name === BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE) {
			console.log(`\x1b[43m\x1b[30m\x1b[1m >>> Calling handleEmailAttachmentSave \x1b[0m`);
			return this.handleEmailAttachmentSave(job.data, job.id?.toString());
		}

		if (job.name === BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE) {
			console.log(`\x1b[43m\x1b[30m\x1b[1m >>> Calling handleProcessPricelistFile \x1b[0m`);
			return this.handleProcessPricelistFile(job.data);
		}

		console.log(`\x1b[41m\x1b[37m\x1b[1m ❌ Unknown job: ${job.name} \x1b[0m`);
		throw new Error(`Unknown job: ${job.name}`);
	}

	/**
	 * Обработчик EMAIL_ATTACHMENT_SAVE
	 * Создает запись в price_list_upload и запускает задачу PROCESS_PRICELIST_FILE
	 */
	@CreateRequestContext()
	private async handleEmailAttachmentSave(
		data: {
			filePath: string;
			dbFilePath?: string; // Относительный путь для БД
			priceListId: number;
			originalFilename?: string;
			fromAddress?: string;
		},
		jobId?: string,
	) {
		this.logger.log(
			`[EMAIL_ATTACHMENT_SAVE] Processing file: ${data.filePath} for priceList ${data.priceListId}`,
		);

		try {
			// Находим прайс-лист
			const priceList = await this.em.findOne(PriceListEntity, {
				id: data.priceListId,
			});

			if (!priceList) {
				throw new Error(`PriceList with id ${data.priceListId} not found`);
			}

			// Создаем запись в price_list_upload
			const upload = new PriceListUploadEntity();
			upload.filename = data.originalFilename || pathBasename(data.filePath);
			upload.filepath = data.dbFilePath || null;
			upload.fromAddress = data.fromAddress || null;
			upload.originalRowNumber = 0; // Будет обновлено при обработке файла
			upload.validRows = null;
			upload.status = PriceListUploadStatus.PROCESSING;
			upload.jobId = jobId || null;
			upload.pricelist = priceList;
			upload.user = null; // Для email загрузки user = null

			await this.em.persistAndFlush(upload);

			this.logger.log(
				`[EMAIL_ATTACHMENT_SAVE] Created price_list_upload record: id=${upload.id}, filename=${upload.filename}`,
			);

			// Создаем задачу PROCESS_PRICELIST_FILE с uploadId
			const processJob = await this.queue.add(
				BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
				{
					uploadId: upload.id,
					filePath: data.filePath, // Временно передаем для обратной совместимости
				},
				{
					jobId: `process-${upload.id}`,
				},
			);

			this.logger.log(
				`[EMAIL_ATTACHMENT_SAVE] Created PROCESS_PRICELIST_FILE job: ${processJob.id} for upload ${upload.id}`,
			);

			return {
				success: true,
				uploadId: upload.id,
				processJobId: processJob.id,
			};
		} catch (error) {
			this.logger.error(
				`[EMAIL_ATTACHMENT_SAVE] Failed to process: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	/**
	 * Обработчик PROCESS_PRICELIST_FILE
	 * Обрабатывает файл прайс-листа по uploadId
	 */
	@CreateRequestContext()
	private async handleProcessPricelistFile(data: {
		uploadId: number;
		filePath?: string; // Временно для обратной совместимости
	}) {
		console.log(`\n\x1b[46m\x1b[30m\x1b[1m ═══ handleProcessPricelistFile STARTED ═══ \x1b[0m`);
		console.log(`\x1b[46m\x1b[30m\x1b[1m uploadId: ${data.uploadId} \x1b[0m`);
		console.log(`\x1b[46m\x1b[30m\x1b[1m filePath: ${data.filePath} \x1b[0m\n`);

		try {
			console.log(
				`\x1b[36m[handleProcessPricelistFile] Fetching PriceListUpload from DB...\x1b[0m`,
			);

			// Получаем запись price_list_upload
			const upload = await this.em.findOne(
				PriceListUploadEntity,
				{ id: data.uploadId },
				{ populate: ['pricelist', 'user'] },
			);

			if (!upload) {
				console.log(
					`\x1b[41m\x1b[37m\x1b[1m ❌ PriceListUpload ${data.uploadId} NOT FOUND in DB! \x1b[0m`,
				);
				throw new Error(`PriceListUpload with id ${data.uploadId} not found`);
			}

			console.log(
				`\x1b[32m✓ Found upload: id=${upload.id}, filename=${upload.filename}\x1b[0m`,
			);

			// Проверяем, что есть путь к файлу
			// Если filePath не передан, пытаемся получить из upload.filepath
			let filePath = data.filePath;
			if (!filePath && upload.filepath) {
				// Если передан относительный путь из БД, нужно восстановить полный путь
				const baseFolder = this.coreConfig.folderNas;
				const baseDir = pathIsAbsolute(baseFolder)
					? baseFolder
					: pathResolve(process.cwd(), baseFolder);
				// Убираем ведущий слеш из upload.filepath
				const relativePath = upload.filepath.startsWith('/')
					? upload.filepath.slice(1)
					: upload.filepath;
				filePath = pathJoin(baseDir, relativePath);
			}
			if (!filePath) {
				throw new Error(`File path not provided for upload ${data.uploadId}`);
			}

			const source = upload.user ? 'REST API' : 'EMAIL';
			this.logger.log(
				`[PROCESS_PRICELIST_FILE] Processing file: ${upload.filename} for priceList ${upload.pricelist?.id}, user ${upload.user?.id} (source: ${source})`,
			);

			const options: FileProcessingOptions = {
				uploadId: upload.id,
				uploadEntity: upload, // Передаем уже загруженную entity (оптимизация)
				filePath,
			};

			console.log(`\x1b[33m⏳ Calling fileProcessingService.processFile...\x1b[0m`);

			const result = await this.fileProcessingService.processFile(options);

			console.log(`\n\x1b[42m\x1b[30m\x1b[1m ✓ PROCESS_PRICELIST_FILE COMPLETED \x1b[0m`);
			console.log(`\x1b[42m\x1b[30m\x1b[1m uploadId: ${upload.id} \x1b[0m`);
			console.log(
				`\x1b[42m\x1b[30m\x1b[1m result: ${result.success ? 'SUCCESS' : 'FAILED'} \x1b[0m\n`,
			);

			// Если обработка завершилась неудачно (success: false), обновляем статус и errorMessage
			if (!result.success) {
				const errorMessage = result.message || 'Failed to process pricelist file';
				this.logger.warn(
					`[PROCESS_PRICELIST_FILE] Processing failed for upload ${upload.id}: ${errorMessage}`,
				);

				try {
					const truncatedError =
						errorMessage.length > 5000 ? errorMessage.slice(0, 5000) : errorMessage;
					await this.em.nativeUpdate(
						PriceListUploadEntity,
						{ id: upload.id },
						{
							status: PriceListUploadStatus.FAILED,
							errorMessage: truncatedError,
						},
					);
					this.logger.log(
						`[PROCESS_PRICELIST_FILE] Updated status to FAILED for upload ${upload.id}`,
					);
				} catch (updateErr) {
					this.logger.error(
						`[PROCESS_PRICELIST_FILE] Failed to update error status: ${(updateErr as Error).message}`,
					);
				}
			}

			return result;
		} catch (error) {
			const errorMessage = (error as Error).message || String(error);
			this.logger.error(
				`[PROCESS_PRICELIST_FILE] Failed for upload ${data.uploadId}: ${errorMessage}`,
				(error as Error).stack,
			);

			// Обновляем статус на FAILED и сохраняем ошибку в БД
			try {
				const upload = await this.em.findOne(PriceListUploadEntity, { id: data.uploadId });
				if (upload) {
					const truncatedError =
						errorMessage.length > 5000 ? errorMessage.slice(0, 5000) : errorMessage;
					await this.em.nativeUpdate(
						PriceListUploadEntity,
						{ id: data.uploadId },
						{
							status: PriceListUploadStatus.FAILED,
							errorMessage: truncatedError,
						},
					);
				}
			} catch (updateErr) {
				this.logger.error(`Failed to update error status: ${(updateErr as Error).message}`);
			}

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
