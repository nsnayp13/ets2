import { Injectable } from '@nestjs/common';
import { join as pathJoin, resolve as pathResolve, isAbsolute } from 'path';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { promises as fs } from 'node:fs';
import { CoreConfig } from '@ets/config';
import { EntityManager } from '@mikro-orm/core';
import { FileEntity } from '@ets/service';

const REL_DIR = 'uploads/refund/attachments';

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

		for (const attachment of attachments) {
			const id = attachment.id?.trim();
			if (!id) {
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
		}

		if (entities.length > 0) {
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
		};
		return mimeByExt[ext] || 'application/octet-stream';
	}
}
