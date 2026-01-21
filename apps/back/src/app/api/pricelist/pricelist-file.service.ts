import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
import { BULL_JOBS_EVENTS, CoreConfig, BULL_QUEUES } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	PriceListUploadEntity,
	PriceListUploadStatus,
	PriceListEntity,
	UserEntity,
} from '@ets/service';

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

			// 4. Создаем задачу PROCESS_PRICELIST_FILE с uploadId
			const job = await this.pricelistQueue.add(
				BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
				{
					uploadId: upload.id,
					filePath, // Путь к файлу на диске
				},
				{
					jobId: `rest-upload-${upload.id}`,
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
}
