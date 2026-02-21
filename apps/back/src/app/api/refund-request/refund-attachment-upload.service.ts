import { Injectable } from '@nestjs/common';
import { join as pathJoin, resolve as pathResolve, isAbsolute } from 'path';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { promises as fs } from 'node:fs';
import { CoreConfig } from '@ets/config';

const REL_DIR = 'uploads/refund/attachments';

/** Файл из multipart (memory storage) */
export interface UploadedFileRef {
	originalname?: string;
	size: number;
	buffer?: Buffer;
}

@Injectable()
export class RefundAttachmentUploadService {
	constructor(private readonly coreConfig: CoreConfig) {}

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
}
