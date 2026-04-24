import { BadRequestException, Injectable } from '@nestjs/common';
import { join as pathJoin, resolve as pathResolve, isAbsolute } from 'path';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { promises as fs } from 'node:fs';
import { CoreConfig } from '@ets/config';
import { EntityManager } from '@mikro-orm/core';
import { FileEntity } from '@ets/service';
import {
	LEGACY_REFUND_UPLOADS_PATH_PREFIX,
	REFUND_NESTED_UPLOADS_PATH_PREFIX,
} from '@common/refund-file-upload.constants';

const REL_DIR = REFUND_NESTED_UPLOADS_PATH_PREFIX;

/** Файл из multipart (memory storage) */
export interface UploadedFileRef {
	originalname?: string;
	size: number;
	buffer?: Buffer;
}

@Injectable()
export class RefundAttachmentUploadService {
	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly em: EntityManager,
	) {}

	async saveFiles(files: UploadedFileRef[]): Promise<{ id: string; fileName: string }[]> {
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = isAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		const targetDir = pathJoin(baseDir, REL_DIR);
		await fs.mkdir(targetDir, { recursive: true });

		const results: { id: string; fileName: string }[] = [];
		for (const file of files) {
			const ext = extname(file.originalname || '').toLowerCase() || '.bin';
			const id = `${randomUUID()}${ext}`;
			const filePath = pathJoin(targetDir, id);
			const buffer = file.buffer;
			if (!buffer || !Buffer.isBuffer(buffer)) {
				throw new Error(`Нет данных файла: ${file.originalname}`);
			}
			await fs.writeFile(filePath, buffer);
			results.push({
				id,
				fileName: file.originalname || id,
			});
		}
		return results;
	}

	async materializeToFileEntities(
		attachments: Array<{ id: string; fileName?: string | null }>,
	): Promise<FileEntity[]> {
		const entities: FileEntity[] = [];
		let hasNewRows = false;

		for (const attachment of attachments) {
			const id = attachment.id?.trim();
			if (!id) {
				continue;
			}

			/**
			 * Два источника `id` у вложений при отправке заявки:
			 * 1) Staging: multipart `POST /refund/attachments/upload` — имя файла на диске (`uuid.ext`).
			 * 2) Уже сохранённый файл: `POST /files/upload` с `folder=refund_site_files` (или устаревший `refund-attachments`; NAS: `uploads/refund/attachments/`) — числовой id строки `public.file`.
			 * Раньше числовой id ошибочно воспринимался как имя файла в `uploads/refund/attachments/`, из-за чего в БД
			 * появлялась вторая строка с неверным filepath, не совпадающим с реальным файлом на NAS.
			 */
			if (/^\d+$/.test(id)) {
				const existing = await this.em.findOne(FileEntity, { id: Number(id) });
				if (!existing) {
					throw new BadRequestException(`Файл вложения не найден (id=${id})`);
				}
				const normPath = existing.filepath.replace(/\\/g, '/');
				const allowedRefundPath =
					normPath.startsWith(`${LEGACY_REFUND_UPLOADS_PATH_PREFIX}/`) ||
					normPath.startsWith(`${REFUND_NESTED_UPLOADS_PATH_PREFIX}/`);
				if (!allowedRefundPath) {
					throw new BadRequestException(`Недопустимый файл вложения (id=${id})`);
				}
				// Битые строки после старого бага: filepath = .../refund/attachments/<число> без реального файла
				if (normPath.startsWith(`${REFUND_NESTED_UPLOADS_PATH_PREFIX}/`)) {
					const base = normPath.split('/').pop() ?? '';
					if (/^\d+$/.test(base)) {
						throw new BadRequestException(
							`Файл вложения повреждён (некорректный путь в хранилище). Загрузите файл заново (id=${id})`,
						);
					}
				}
				entities.push(existing);
				continue;
			}

			const relativePath = `${REL_DIR}/${id}`.replace(/\\/g, '/');
			const file = new FileEntity();
			file.filename = attachment.fileName?.trim() || id;
			file.filepath = relativePath;
			file.mimeType = this.guessMimeType(id);
			file.saved = true;
			this.em.persist(file);
			entities.push(file);
			hasNewRows = true;
		}

		if (hasNewRows) {
			await this.em.flush();
		}

		return entities;
	}

	private guessMimeType(filename: string): string {
		const ext = extname(filename).toLowerCase();
		const mimeByExt: Record<string, string> = {
			'.pdf': 'application/pdf',
			'.jpg': 'image/jpeg',
			'.jpeg': 'image/jpeg',
			'.png': 'image/png',
			'.gif': 'image/gif',
			'.webp': 'image/webp',
			'.doc': 'application/msword',
			'.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			'.xls': 'application/vnd.ms-excel',
			'.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'.zip': 'application/zip',
			'.rar': 'application/vnd.rar',
			'.txt': 'text/plain',
		};
		return mimeByExt[ext] || 'application/octet-stream';
	}
}
