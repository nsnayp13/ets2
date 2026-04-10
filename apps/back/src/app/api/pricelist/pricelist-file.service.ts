import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
import { BULL_JOBS_EVENTS, CoreConfig, BULL_QUEUES } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	PriceListUploadEntity,
	PriceListUploadStatus,
	PriceListEntity,
	UserEntity,
} from '@ets/service';
import { PRICELIST_PROCESS_JOB_ID } from '@ets/config';

@Injectable()
export class PricelistFileService {
	private readonly logger = new Logger(PricelistFileService.name);

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly em: EntityManager,
		@InjectQueue(BULL_QUEUES.PRICELIST_UPLOADS) private pricelistQueue: Queue,
	) {}

	@CreateRequestContext()
	async uploadFile(file: any, priceListId: number, userId: number) {
		try {
			// 1. Сохраняем файл на диск
			const baseFolder = this.coreConfig.folderNas;
			const baseDir = pathIsAbsolute(baseFolder)
				? baseFolder
				: pathResolve(process.cwd(), baseFolder);

			const relDir = this.coreConfig.emailAttachmentsDir;
			const targetDir = pathJoin(baseDir, relDir);

			await fs.mkdir(targetDir, { recursive: true });

			const timestamp = Date.now();
			const safeName = file.originalname.replace(/[^\p{L}\p{N} ._-]/gu, '_');
			const newFileName = `${userId}_${timestamp}_${randomUUID()}_${safeName}`;
			const filePath = pathJoin(targetDir, newFileName);

			await fs.writeFile(filePath, file.buffer);

			// Формируем относительный путь для БД: /uploads/pricelist_uploads/email_attachments/filename
			const dbFilePath = `/${relDir.replace(/\\/g, '/')}/${newFileName}`;

			this.logger.log(
				`[REST API] File saved: ${newFileName} for user ${userId}, priceList ${priceListId}`,
			);

			// 2. Находим прайс-лист и пользователя
			const priceList = await this.em.findOne(PriceListEntity, { id: priceListId });
			if (!priceList) {
				throw new Error(`PriceList with id ${priceListId} not found`);
			}

			const user = await this.em.findOne(UserEntity, { id: userId });
			if (!user) {
				throw new Error(`User with id ${userId} not found`);
			}

			// 3. Создаем запись в price_list_upload
			const upload = new PriceListUploadEntity();
			upload.filename = file.originalname;
			upload.filepath = dbFilePath;
			upload.fromAddress = `Manual upload by user ${userId}`;
			upload.originalRowNumber = 0; // Будет обновлено при обработке
			upload.validRows = null;
			upload.status = PriceListUploadStatus.PROCESSING;
			upload.pricelist = priceList;
			upload.user = user;

			await this.em.persistAndFlush(upload);

			this.logger.log(
				`[REST API] Created price_list_upload record: id=${upload.id}, filename=${upload.filename}`,
			);

			// 4. Создаем задачу PROCESS_PRICELIST_FILE с uploadId (единый jobId для retry)
			const job = await this.pricelistQueue.add(
				BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
				{
					uploadId: upload.id,
					filePath, // Путь к файлу на диске
					usePreviousUploadValidation: false,
				},
				{
					jobId: PRICELIST_PROCESS_JOB_ID(upload.id),
				},
			);

			this.logger.log(
				`[REST API] Created PROCESS_PRICELIST_FILE job: ${job.id} for upload ${upload.id}`,
			);

			return {
				success: true,
				message: 'File uploaded successfully',
				filename: newFileName,
				uploadId: upload.id,
				jobId: job.id,
				filePath: dbFilePath,
			};
		} catch (error) {
			this.logger.error(
				`Failed to upload file: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	/**
	 * Повторная обработка загрузки (retry) — вызывает Bull job.retry() для существующей задачи.
	 * Если задача уже удалена из очереди, создаёт новую.
	 */
	@CreateRequestContext()
	async retryUpload(
		uploadId: number,
	): Promise<{ success: boolean; jobId?: string; error?: string }> {
		const upload = await this.em.findOne(PriceListUploadEntity, uploadId, {
			populate: ['pricelist'],
		});
		if (!upload) {
			return { success: false, error: `Запись загрузки не найдена: id=${uploadId}` };
		}
		if (!upload.filepath) {
			return {
				success: false,
				error: `Путь к файлу не указан для загрузки id=${uploadId}`,
			};
		}

		const jobId = PRICELIST_PROCESS_JOB_ID(uploadId);
		const existingJob = await Job.fromId(this.pricelistQueue, jobId);

		if (existingJob) {
			// Задача есть в очереди — вызываем retry
			try {
				await existingJob.retry('completed');
				this.logger.log(
					`[RETRY] Job ${jobId} retried via Bull job.retry() for upload ${uploadId}`,
				);
				await this.em.nativeUpdate(
					PriceListUploadEntity,
					{ id: uploadId },
					{
						status: PriceListUploadStatus.PROCESSING,
						errorMessage: null,
					},
				);
				return { success: true, jobId };
			} catch (e) {
				this.logger.warn(
					`[RETRY] job.retry() failed for ${jobId}: ${(e as Error).message}, creating new job`,
				);
			}
		}

		// Задачи нет (удалена после removeOnComplete) — создаём новую
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		const relativePath = upload.filepath.startsWith('/')
			? upload.filepath.slice(1)
			: upload.filepath;
		const filePath = pathJoin(baseDir, relativePath);

		await this.em.nativeUpdate(
			PriceListUploadEntity,
			{ id: uploadId },
			{
				status: PriceListUploadStatus.PROCESSING,
				errorMessage: null,
			},
		);

		const job = await this.pricelistQueue.add(
			BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
			{ uploadId, filePath, usePreviousUploadValidation: false },
			{ jobId },
		);

		this.logger.log(
			`[RETRY] Created new PROCESS_PRICELIST_FILE job: ${job.id} for upload ${uploadId}`,
		);
		return { success: true, jobId: String(job.id) };
	}

	/**
	 * Ставит задачу воркеру: найти последнее IMAP-письмо от autoLoadingEmail и прогнать тот же конвейер автозагрузки.
	 */
	@CreateRequestContext()
	async enqueueForceLatestAutoloadEmail(
		priceListId: number,
	): Promise<{ ok: boolean; message?: string | null }> {
		const pl = await this.em.findOne(PriceListEntity, { id: priceListId });
		if (!pl) {
			return { ok: false, message: 'Прайс-лист не найден' };
		}
		if (!pl.autoLoadingEnabled) {
			return { ok: false, message: 'Автозагрузка с почты выключена для этого прайса' };
		}
		if (!(pl.autoLoadingEmail || '').trim()) {
			return { ok: false, message: 'Не указан email отправителя в настройках прайса' };
		}
		try {
			const job = await this.pricelistQueue.add(
				BULL_JOBS_EVENTS.FORCE_LATEST_AUTOLOAD_EMAIL_FETCH,
				{ priceListId },
				{ jobId: `force-autoload-email-${priceListId}-${Date.now()}` },
			);
			this.logger.log(
				`[FORCE AUTOLOAD EMAIL] Queued job ${job.id} for priceListId=${priceListId}`,
			);
			return { ok: true, message: 'Задача поставлена в очередь' };
		} catch (e) {
			const msg = (e as Error).message;
			this.logger.error(`enqueueForceLatestAutoloadEmail: ${msg}`);
			return { ok: false, message: msg };
		}
	}
}
