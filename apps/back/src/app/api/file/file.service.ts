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

	/**
	 * Получает полный путь к файлу из относительного пути в БД
	 * Поддерживает как относительные пути (uploads/files/...), так и старые полные пути
	 */
	private getFullFilePath(relativePath: string): string {
		// Если путь уже абсолютный (старые записи), возвращаем как есть
		if (pathIsAbsolute(relativePath)) {
			return relativePath;
		}

		// Восстанавливаем полный путь из относительного
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);

		return pathJoin(baseDir, relativePath);
	}

	/**
	 * Получает файл как Buffer для прямого возврата в HTTP ответе
	 * Используется для публичных эндпоинтов (например, userImg)
	 */
	@CreateRequestContext()
	async getFileBuffer(fileEntity: FileEntity): Promise<{ buffer: Buffer; mimeType: string }> {
		const fullFilePath = this.getFullFilePath(fileEntity.filepath);
		const buffer = await fs.readFile(fullFilePath);
		return { buffer, mimeType: fileEntity.mimeType };
	}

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

		const subFolder = dto.folder ? dto.folder : 'files';
		const uploadDir = pathJoin(baseDir, 'uploads', subFolder);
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
		// В БД сохраняем относительный путь с прямыми слешами: uploads/<folder>/...
		const relativePath = pathJoin('uploads', subFolder, newFileName).replace(/\\/g, '/');
			const fileEntity = new FileEntity();
			fileEntity.filename = dto.filename;
			fileEntity.filepath = relativePath;
			fileEntity.mimeType = dto.mimeType;
			fileEntity.saved = false;

			await this.em.persistAndFlush(fileEntity);

			this.logger.log(
				`[REST API] Created file entity: id=${fileEntity.id}, filename=${fileEntity.filename}, filepath=${fileEntity.filepath}`,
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
			// Восстанавливаем полный путь из относительного для чтения с диска
			try {
				const fullFilePath = this.getFullFilePath(fileEntity.filepath);
				const fileBuffer = await fs.readFile(fullFilePath);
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

			// Восстанавливаем полный путь из относительного для записи на диск
			const fullFilePath = this.getFullFilePath(fileEntity.filepath);
			const buffer = Buffer.from(base64, 'base64');
			await fs.writeFile(fullFilePath, buffer);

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
