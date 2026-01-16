import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { CoreConfig } from '@ets/config';
import { FileEntity } from '@ets/service';
import { randomUUID } from 'crypto';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { promises as fs } from 'fs';
import { UploadFileDto } from './dto/upload-file.dto';

@Injectable()
export class FileService {
	private readonly logger = new Logger(FileService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly coreConfig: CoreConfig,
	) {}

	@CreateRequestContext()
	async uploadFile(dto: UploadFileDto, userId: number): Promise<FileEntity> {
		try {
			// 1. Декодируем base64
			const buffer = Buffer.from(dto.base64, 'base64');

			// 2. Сохраняем в nas папку
			const baseFolder = this.coreConfig.folderNas;
			const baseDir = pathIsAbsolute(baseFolder)
				? baseFolder
				: pathResolve(process.cwd(), baseFolder);

			const uploadDir = pathJoin(baseDir, 'uploads', 'files');
			await fs.mkdir(uploadDir, { recursive: true });

			const timestamp = Date.now();
			const safeName = dto.filename.replace(/[^\p{L}\p{N} ._-]/gu, '_');
			const newFileName = `${userId}_${timestamp}_${randomUUID()}_${safeName}`;
			const filePath = pathJoin(uploadDir, newFileName);

			await fs.writeFile(filePath, buffer);

			this.logger.log(
				`[REST API] File saved: ${newFileName} for user ${userId}, path: ${filePath}`,
			);

			// 3. Создаем FileEntity
			const fileEntity = new FileEntity();
			fileEntity.filename = dto.filename;
			fileEntity.filepath = filePath;
			fileEntity.mimeType = dto.mimeType;
			fileEntity.saved = false;

			await this.em.persistAndFlush(fileEntity);

			this.logger.log(
				`[REST API] Created file entity: id=${fileEntity.id}, filename=${fileEntity.filename}`,
			);

			// 4. Возвращаем с previewUrl (base64 для отображения)
			const previewUrl = `data:${dto.mimeType};base64,${dto.base64}`;
			return {
				...fileEntity,
				previewUrl,
			} as FileEntity & { previewUrl: string };
		} catch (error) {
			this.logger.error(
				`Failed to upload file: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	@CreateRequestContext()
	async getFileById(id: number): Promise<FileEntity> {
		try {
			const fileEntity = await this.em.findOne(FileEntity, { id });
			if (!fileEntity) {
				throw new Error(`File with id ${id} not found`);
			}

			// Читаем файл и создаем previewUrl
			try {
				const fileBuffer = await fs.readFile(fileEntity.filepath);
				const base64 = fileBuffer.toString('base64');
				const previewUrl = `data:${fileEntity.mimeType};base64,${base64}`;

				return {
					...fileEntity,
					previewUrl,
				} as FileEntity & { previewUrl: string };
			} catch (fileError) {
				this.logger.warn(
					`Failed to read file for preview: ${fileEntity.filepath}`,
					fileError,
				);
				// Возвращаем без previewUrl, если файл не найден
				return fileEntity;
			}
		} catch (error) {
			this.logger.error(
				`Failed to get file: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	@CreateRequestContext()
	async updateFile(id: number, base64: string, userId: number): Promise<FileEntity> {
		try {
			const fileEntity = await this.em.findOne(FileEntity, { id });
			if (!fileEntity) {
				throw new Error(`File with id ${id} not found`);
			}

			const buffer = Buffer.from(base64, 'base64');
			await fs.writeFile(fileEntity.filepath, buffer);

			fileEntity.updatedAt = new Date();
			await this.em.flush();

			this.logger.log(`[REST API] Updated file: id=${id} for user ${userId}`);

			// Возвращаем с previewUrl
			const previewUrl = `data:${fileEntity.mimeType};base64,${base64}`;
			return {
				...fileEntity,
				previewUrl,
			} as FileEntity & { previewUrl: string };
		} catch (error) {
			this.logger.error(
				`Failed to update file: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}
}
