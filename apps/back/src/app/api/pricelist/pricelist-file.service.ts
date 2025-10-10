import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
import { BULL_JOBS_EVENTS, CoreConfig } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';

@Injectable()
export class PricelistFileService {
	private readonly logger = new Logger(PricelistFileService.name);

	constructor(
		private readonly coreConfig: CoreConfig,
		@InjectQueue(BULL_QUEUES.PRICELIST_UPLOADS) private emailAttachmentsQueue: Queue,
	) {}

	async uploadFile(file: any, priceListId: number, userId: number) {
		try {
			// Базовая директория: абсолютный FOLDER_NAS или относительный к process.cwd()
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

			this.logger.log(
				`[REST API] File uploaded: ${newFileName} for user ${userId}, priceList ${priceListId}`,
			);

			const job = await this.emailAttachmentsQueue.add(
				BULL_JOBS_EVENTS.PROCESS_PRICELIST_FILE,
				{
					filePath,
					priceListId,
					userId,
					originalFilename: file.originalname,
				},
				// {
				// 	jobId: `rest-uid-${userId}`,
				// },
			);

			this.logger.log(`[REST API] job ${job.id}`);

			return {
				success: true,
				message: 'File uploaded successfully',
				filename: newFileName,
				filePath: pathJoin(baseFolder, relDir, newFileName),
			};
		} catch (error) {
			this.logger.error(`Failed to upload file: ${error.message}`, error.stack);
			throw error;
		}
	}
}
