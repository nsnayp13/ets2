import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import {
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
	extname,
} from 'path';
import { randomUUID } from 'crypto';
import { CoreConfig } from '@ets/config';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { RefundBrandDocumentEntity, RefundBrandResponsibleEntity } from '@ets/service';

@Injectable()
export class RefundBrandDocumentFileService {
	private readonly logger = new Logger(RefundBrandDocumentFileService.name);

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly em: EntityManager,
	) {}

	@CreateRequestContext()
	async uploadFile(
		file: any,
		refundBrandResponsibleId: number,
	): Promise<RefundBrandDocumentEntity> {
		let filePath: string | null = null;

		try {
			// 1. Проверяем refund brand responsible перед сохранением файла
			const refundBrandResponsible = await this.em.findOne(RefundBrandResponsibleEntity, {
				id: refundBrandResponsibleId,
			});
			if (!refundBrandResponsible) {
				throw new Error(
					`RefundBrandResponsible with id ${refundBrandResponsibleId} not found`,
				);
			}

			// 2. Сохраняем файл на диск
			const baseFolder = this.coreConfig.folderNas;
			const baseDir = pathIsAbsolute(baseFolder)
				? baseFolder
				: pathResolve(process.cwd(), baseFolder);

			// Путь: nas/media/refund-brand-documents
			const relDir = 'media/refund-brand-documents';
			const targetDir = pathJoin(baseDir, relDir);

			await fs.mkdir(targetDir, { recursive: true });

			const timestamp = Date.now();
			const fileExtension = extname(file.originalname).toLowerCase();
			const newFileName = `${timestamp}_${randomUUID()}${fileExtension}`;
			filePath = pathJoin(targetDir, newFileName);

			// Проверяем наличие буфера
			if (!file.buffer || !Buffer.isBuffer(file.buffer)) {
				throw new Error('Invalid file buffer');
			}

			await fs.writeFile(filePath, file.buffer);

			// Формируем относительный путь для БД: media/refund-brand-documents/filename
			const dbFilePath = `${relDir}/${newFileName}`;

			// 3. Создаем запись в refund_brand_documents
			const document = new RefundBrandDocumentEntity();
			document.refundBrandResponsible = refundBrandResponsible;
			document.fileName = file.originalname;
			document.ext = fileExtension.replace('.', '');
			document.filePath = dbFilePath;

			await this.em.persistAndFlush(document);

			return document;
		} catch (error) {
			// Очищаем файл при ошибке БД
			if (filePath) {
				try {
					await fs.unlink(filePath);
				} catch (unlinkError) {
					this.logger.error(
						`Failed to cleanup file ${filePath}: ${(unlinkError as Error).message}`,
					);
				}
			}

			this.logger.error(
				`Failed to upload file ${file.originalname}: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}
}
