import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES, CoreConfig, PRICELIST_PROCESS_JOB_ID } from '@ets/config';
import { Job, Queue } from 'bullmq';
import { Logger } from '@nestjs/common';
import { FileProcessingService, FileProcessingOptions } from './file-processing.service';
import { PriceUploadErrors } from './price-upload-error-messages';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { PriceListUploadEntity, PriceListUploadStatus, PriceListEntity } from '@ets/service';
import {
	basename as pathBasename,
	dirname as pathDirname,
	extname as pathExtname,
	join as pathJoin,
	relative as pathRelative,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
} from 'path';
import { randomUUID } from 'crypto';
import { NasFilePreviewService } from './nas-file-preview.service';
import { PricelistAutoloadForceFetchService } from './pricelist-autoload-force-fetch.service';

/**
 * Долгая блокировка: парсинг xlsx/xls в @e965/xlsx синхронный и может занимать минуты на больших файлах,
 * из‑за чего event loop не отдаёт управление и BullMQ не успевает продлить lock (дефолт ~30 с).
 * Без увеличения lockDuration задачи на файлах от нескольких МБ стабильно уходят в stalled/повторы.
 * Вызовы ChatGPT в цепочке — до 10 мин (см. chatgpt.service).
 * Батчи в FileProcessingService дают await между чанками — lock продлевается. lockDuration — запас на один
 * тяжёлый чанк + парсинг xlsx без yield (порядка ~350 строк/мин на вставке → 8000 строк < 30 мин).
 */
@Processor(BULL_QUEUES.PRICELIST_UPLOADS, {
	/** До 2 job параллельно на воркере (все имена в очереди: PROCESS_PRICELIST_FILE, EMAIL_ATTACHMENT_SAVE, force-email и т.д.). */
	concurrency: 2,
	lockDuration: 30 * 60 * 1000, // 30 мин
	maxStalledCount: 5,
})
export class PricelistFileQueueProcessor extends WorkerHost {
	private readonly logger = new Logger(PricelistFileQueueProcessor.name);

	constructor(
		private readonly fileProcessingService: FileProcessingService,
		private readonly nasFilePreviewService: NasFilePreviewService,
		private readonly pricelistAutoloadForceFetchService: PricelistAutoloadForceFetchService,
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
			return this.handleProcessPricelistFile(job, job.data);
		}

		if (job.name === BULL_JOBS_EVENTS.FORCE_LATEST_AUTOLOAD_EMAIL_FETCH) {
			const priceListId = job.data?.priceListId;
			if (typeof priceListId !== 'number') {
				await job.log(
					'[ОШИБКА] FORCE_LATEST_AUTOLOAD_EMAIL_FETCH: в data должен быть number priceListId',
				);
				throw new Error('FORCE_LATEST_AUTOLOAD_EMAIL_FETCH: priceListId required');
			}
			const t0 = Date.now();
			const jobCtx = {
				bullJobId: job.id,
				attemptsMade: job.attemptsMade,
				jobLog: async (line: string) => {
					await job.log(line);
				},
			};
			await job.log(
				`[НАЧАЛО] FORCE_LATEST_AUTOLOAD_EMAIL_FETCH priceListId=${priceListId} jobId=${job.id} attempt=${job.attemptsMade} queue=${BULL_QUEUES.PRICELIST_UPLOADS}`,
			);
			this.logger.log(
				`[FORCE_AUTOLOAD_JOB processor] START jobId=${job.id} attempt=${job.attemptsMade} priceListId=${priceListId} queue=${BULL_QUEUES.PRICELIST_UPLOADS}`,
			);
			try {
				const result = await this.pricelistAutoloadForceFetchService.run(priceListId, jobCtx);
				await job.log(
					`[ГОТОВО] jobsQueued=${result.jobsQueued} durationMs=${Date.now() - t0}`,
				);
				this.logger.log(
					`[FORCE_AUTOLOAD_JOB processor] OK jobId=${job.id} attempt=${job.attemptsMade} priceListId=${priceListId} jobsQueued=${result.jobsQueued} durationMs=${Date.now() - t0}`,
				);
				return result;
			} catch (e) {
				const err = e as Error;
				const msg = err?.message ?? String(e);
				await job.log(`[ОШИБКА] ${msg}`);
				this.logger.error(
					`[FORCE_AUTOLOAD_JOB processor] FAIL jobId=${job.id} attempt=${job.attemptsMade} priceListId=${priceListId} durationMs=${Date.now() - t0} error=${msg}`,
					err?.stack,
				);
				if (msg.includes('UID SEARCH')) {
					const hint =
						'[ПОДСКАЗКА] «UID SEARCH» в тексте = команда UID SEARCH (node-imap). Принудительная загрузка шлёт seq.search/seq.fetch. Проверьте образ workers и логи EmailWatcherService.';
					await job.log(hint);
					this.logger.warn(`[FORCE_AUTOLOAD_JOB processor] ${hint}`);
				}
				if (msg.includes('SEQ SEARCH') || msg.includes('SEARCH Backend error')) {
					const hint =
						'[ПОДСКАЗКА] Ошибки SEARCH на Yandex: обход через FETCH заголовков последних писем INBOX. Образ workers должен быть актуален; письмо должно попадать в окно сканирования.';
					await job.log(hint);
					this.logger.warn(`[FORCE_AUTOLOAD_JOB processor] ${hint}`);
				}
				throw e;
			}
		}

		console.log(`\x1b[41m\x1b[37m\x1b[1m ❌ Unknown job: ${job.name} \x1b[0m`);
		throw new Error(`Unknown job: ${job.name}`);
	}

	private static readonly MAX_FILES_PER_ARCHIVE = 50;

	/**
	 * Обработчик EMAIL_ATTACHMENT_SAVE
	 * Создает запись в price_list_upload и запускает задачу PROCESS_PRICELIST_FILE.
	 * Для .zip и .rar — распаковывает поддерживаемые файлы (csv/xlsx/xls/txt) и для каждого создаёт отдельную загрузку (RAR через 7-Zip).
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
			const priceList = await this.em.findOne(PriceListEntity, {
				id: data.priceListId,
			});

			if (!priceList) {
				throw new Error(`PriceList with id ${data.priceListId} not found`);
			}

			const baseFolder = this.coreConfig.folderNas;
			const baseDir = pathIsAbsolute(baseFolder)
				? baseFolder
				: pathResolve(process.cwd(), baseFolder);

			const ext = pathExtname(data.filePath).toLowerCase();

			if (ext === '.zip' || ext === '.rar') {
				const baseNoExt = pathBasename(data.filePath, pathExtname(data.filePath));
				const extractDir = pathJoin(
					pathDirname(data.filePath),
					`${baseNoExt}_extract_${randomUUID()}`,
				);
				const maxFiles = PricelistFileQueueProcessor.MAX_FILES_PER_ARCHIVE;
				const extracted =
					ext === '.zip'
						? await this.nasFilePreviewService.extractSupportedFilesFromZipToDirectory(
								data.filePath,
								extractDir,
								{ maxFiles },
							)
						: await this.nasFilePreviewService.extractSupportedFilesFromRarToDirectory(
								data.filePath,
								extractDir,
								{ maxFiles },
							);

				if (extracted.length === 0) {
					const upload = new PriceListUploadEntity();
					upload.filename = data.originalFilename || pathBasename(data.filePath);
					upload.filepath = data.dbFilePath || null;
					upload.fromAddress = data.fromAddress || null;
					upload.originalRowNumber = 0;
					upload.validRows = null;
					upload.status = PriceListUploadStatus.FAILED;
					upload.errorMessage =
						'В архиве нет поддерживаемых файлов прайса (.csv, .xlsx, .xls, .txt) или архив пуст.';
					upload.jobId = jobId || null;
					upload.pricelist = priceList;
					upload.user = null;
					await this.em.persistAndFlush(upload);
					this.logger.warn(
						`[EMAIL_ATTACHMENT_SAVE] Архив без подходящих файлов (${ext}): ${data.filePath}, upload id=${upload.id}`,
					);
					return {
						success: false,
						uploadId: upload.id,
						reason: 'archive_empty_or_no_supported_files',
					};
				}

				this.logger.log(
					`[EMAIL_ATTACHMENT_SAVE] Архив ${ext} распакован в ${extracted.length} файл(ов), каталог: ${extractDir}`,
				);

				const uploadIds: number[] = [];
				const processJobIds: string[] = [];
				for (const absPath of extracted) {
					const rel = pathRelative(baseDir, absPath).replace(/\\/g, '/');
					const dbFilePath = rel.startsWith('..') ? null : `/${rel}`;
					const r = await this.createEmailUploadAndProcessJob({
						priceList,
						filePath: absPath,
						dbFilePath,
						originalFilename: pathBasename(absPath),
						fromAddress: data.fromAddress,
						jobId: undefined,
					});
					uploadIds.push(r.uploadId);
					processJobIds.push(String(r.processJobId));
				}

				return {
					success: true,
					expandedFromArchive: true,
					expandedFromZip: ext === '.zip',
					expandedFromRar: ext === '.rar',
					uploadIds,
					processJobIds,
					archivePath: data.filePath,
				};
			}

			const r = await this.createEmailUploadAndProcessJob({
				priceList,
				filePath: data.filePath,
				dbFilePath: data.dbFilePath ?? null,
				originalFilename: data.originalFilename || pathBasename(data.filePath),
				fromAddress: data.fromAddress,
				jobId,
			});

			return {
				success: true,
				uploadId: r.uploadId,
				processJobId: r.processJobId,
			};
		} catch (error) {
			this.logger.error(
				`[EMAIL_ATTACHMENT_SAVE] Failed to process: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	private async createEmailUploadAndProcessJob(params: {
		priceList: PriceListEntity;
		filePath: string;
		dbFilePath: string | null;
		originalFilename: string;
		fromAddress?: string;
		jobId?: string | null;
	}): Promise<{ uploadId: number; processJobId: string | number }> {
		const { priceList, filePath, dbFilePath, originalFilename, fromAddress, jobId } = params;

		const upload = new PriceListUploadEntity();
		upload.filename = originalFilename;
		upload.filepath = dbFilePath;
		upload.fromAddress = fromAddress || null;
		upload.originalRowNumber = 0;
		upload.validRows = null;
		upload.status = PriceListUploadStatus.PROCESSING;
		upload.jobId = jobId ?? null;
		upload.pricelist = priceList;
		upload.user = null;

		await this.em.persistAndFlush(upload);

		this.logger.log(
			`[EMAIL_ATTACHMENT_SAVE] Created price_list_upload record: id=${upload.id}, filename=${upload.filename}`,
		);

		const processJob = await this.queue.add(
			BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
			{
				uploadId: upload.id,
				filePath,
				usePreviousUploadValidation: false,
			},
			{
				jobId: PRICELIST_PROCESS_JOB_ID(upload.id),
			},
		);

		this.logger.log(
			`[EMAIL_ATTACHMENT_SAVE] Created PROCESS_PRICELIST_FILE job: ${processJob.id} for upload ${upload.id}`,
		);

		return { uploadId: upload.id, processJobId: processJob.id };
	}

	/**
	 * Обработчик PROCESS_PRICELIST_FILE
	 * Обрабатывает файл прайс-листа по uploadId
	 */
	@CreateRequestContext()
	private async handleProcessPricelistFile(
		job: Job,
		data: { uploadId: number; filePath?: string; usePreviousUploadValidation?: boolean },
	) {
		const log = (msg: string) => job.log(msg);

		await log(`[ЭТАП 0] Начало обработки загрузки прайс-листа: uploadId=${data.uploadId}`);

		try {
			// Получаем запись price_list_upload
			const upload = await this.em.findOne(
				PriceListUploadEntity,
				{ id: data.uploadId },
				{ populate: ['pricelist', 'user'] },
			);

			if (!upload) {
				await log(`[ОШИБКА] ${PriceUploadErrors.uploadNotFound(data.uploadId)}`);
				throw new Error(PriceUploadErrors.uploadNotFound(data.uploadId));
			}

			await log(
				`[ЭТАП 0] Загружена запись price_list_upload id=${upload.id}, pricelistId=${upload.pricelist?.id ?? 'н/д'}`,
			);

			// Проверяем, что есть путь к файлу
			let filePath = data.filePath;
			if (!filePath && upload.filepath) {
				const baseFolder = this.coreConfig.folderNas;
				const baseDir = pathIsAbsolute(baseFolder)
					? baseFolder
					: pathResolve(process.cwd(), baseFolder);
				const relativePath = upload.filepath.startsWith('/')
					? upload.filepath.slice(1)
					: upload.filepath;
				filePath = pathJoin(baseDir, relativePath);
			}
			if (!filePath) {
				await log(`[ОШИБКА] ${PriceUploadErrors.noFilePath(data.uploadId)}`);
				throw new Error(PriceUploadErrors.noFilePath(data.uploadId));
			}

			const options: FileProcessingOptions = {
				uploadId: upload.id,
				uploadEntity: upload,
				filePath,
				usePreviousUploadValidation: data.usePreviousUploadValidation === true,
				logFn: async msg => {
					await job.log(msg);
				},
			};

			const result = await this.fileProcessingService.processFile(options);

			console.log(`\n\x1b[42m\x1b[30m\x1b[1m ✓ PROCESS_PRICELIST_FILE COMPLETED \x1b[0m`);
			console.log(`\x1b[42m\x1b[30m\x1b[1m uploadId: ${upload.id} \x1b[0m`);
			console.log(
				`\x1b[42m\x1b[30m\x1b[1m result: ${result.success ? 'SUCCESS' : 'FAILED'} \x1b[0m\n`,
			);

			// Если обработка завершилась неудачно (success: false), обновляем статус и errorMessage
			if (!result.success) {
				const errorMessage = result.message || 'Не удалось обработать файл прайс-листа';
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
					await job.log(`[ОШИБКА] ${truncatedError}`);
				}
			} catch (updateErr) {
				this.logger.error(
					`Не удалось обновить статус ошибки: ${(updateErr as Error).message}`,
				);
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
