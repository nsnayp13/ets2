import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { CoreConfig } from '@ets/config';
import {
	LEGACY_REFUND_SITE_FILE_UPLOAD_FOLDER,
	REFUND_NESTED_UPLOADS_PATH_PREFIX,
	REFUND_SITE_FILE_UPLOAD_FOLDER,
} from '@common/refund-file-upload.constants';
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

	/** Чтение файла с NAS по id `public.file` (для вложений в zip и т.п.). */
	@CreateRequestContext()
	async readFileBufferById(
		id: number,
	): Promise<{ buffer: Buffer; mimeType: string; filename: string } | null> {
		const fileEntity = await this.em.findOne(FileEntity, { id });
		if (!fileEntity) {
			this.logger.warn(`readFileBufferById: file id=${id} not found`);
			return null;
		}
		try {
			const { buffer, mimeType } = await this.getFileBuffer(fileEntity);
			return { buffer, mimeType, filename: fileEntity.filename };
		} catch (e) {
			this.logger.warn(
				`readFileBufferById: cannot read id=${id} path=${fileEntity.filepath}: ${(e as Error).message}`,
			);
			return null;
		}
	}

	@CreateRequestContext()
	async uploadFile(dto: UploadFileDto, userId: number): Promise<FileEntity> {
		try {
			const buffer = Buffer.from(dto.base64, 'base64');
			return await this.saveBufferAsFileEntity({
				buffer,
				originalFilename: dto.filename,
				mimeType: dto.mimeType,
				userId,
				subFolder: dto.folder ? dto.folder : 'files',
				previewBase64: dto.base64,
			});
		} catch (error) {
			this.logger.error(
				`Failed to upload file: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw error;
		}
	}

	/**
	 * Сохраняет произвольный буфер в `uploads/<subFolder>/` и создаёт `FileEntity` (multipart, сервисы без base64).
	 */
	@CreateRequestContext()
	async uploadBuffer(params: {
		buffer: Buffer;
		originalFilename: string;
		mimeType: string;
		userId: number;
		/** Подкаталог внутри uploads (только [a-zA-Z0-9_-], как в UploadFileDto.folder) */
		subFolder: string;
	}): Promise<FileEntity> {
		return this.saveBufferAsFileEntity({
			buffer: params.buffer,
			originalFilename: params.originalFilename,
			mimeType: params.mimeType,
			userId: params.userId,
			subFolder: params.subFolder,
			previewBase64: undefined,
		});
	}

	private resolveUploadDirAndRelativePrefix(
		baseDir: string,
		subFolder: string,
	): { uploadDir: string; relativePrefix: string } {
		if (
			subFolder === REFUND_SITE_FILE_UPLOAD_FOLDER ||
			subFolder === LEGACY_REFUND_SITE_FILE_UPLOAD_FOLDER
		) {
			return {
				uploadDir: pathJoin(baseDir, ...REFUND_NESTED_UPLOADS_PATH_PREFIX.split('/')),
				relativePrefix: REFUND_NESTED_UPLOADS_PATH_PREFIX,
			};
		}
		return {
			uploadDir: pathJoin(baseDir, 'uploads', subFolder),
			relativePrefix: pathJoin('uploads', subFolder).replace(/\\/g, '/'),
		};
	}

	private async saveBufferAsFileEntity(params: {
		buffer: Buffer;
		originalFilename: string;
		mimeType: string;
		userId: number;
		subFolder: string;
		previewBase64?: string;
	}): Promise<FileEntity> {
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);

		const { uploadDir, relativePrefix } = this.resolveUploadDirAndRelativePrefix(
			baseDir,
			params.subFolder,
		);
		await fs.mkdir(uploadDir, { recursive: true });

		const timestamp = Date.now();
		const safeName = params.originalFilename.replace(/[^\p{L}\p{N} ._-]/gu, '_');
		const newFileName = `${params.userId}_${timestamp}_${randomUUID()}_${safeName}`;
		const filePath = pathJoin(uploadDir, newFileName);

		await fs.writeFile(filePath, params.buffer);

		this.logger.log(
			`[FileService] File saved: ${newFileName} for user ${params.userId}, path: ${filePath}`,
		);

		const relativePath = pathJoin(relativePrefix, newFileName).replace(/\\/g, '/');
		const fileEntity = new FileEntity();
		fileEntity.filename = params.originalFilename;
		fileEntity.filepath = relativePath;
		fileEntity.mimeType = params.mimeType;
		fileEntity.saved = false;

		await this.em.persistAndFlush(fileEntity);

		this.logger.log(
			`[FileService] Created file entity: id=${fileEntity.id}, filename=${fileEntity.filename}, filepath=${fileEntity.filepath}`,
		);

		if (params.previewBase64 !== undefined) {
			const previewUrl = `data:${params.mimeType};base64,${params.previewBase64}`;
			return { ...fileEntity, previewUrl } as FileEntity & { previewUrl: string };
		}

		return fileEntity;
	}

	/** Удаляет файл с диска и строку `public.file`. */
	@CreateRequestContext()
	async deleteFileEntity(id: number): Promise<boolean> {
		const fileEntity = await this.em.findOne(FileEntity, { id });
		if (!fileEntity) {
			return false;
		}
		const fullFilePath = this.getFullFilePath(fileEntity.filepath);
		try {
			await fs.unlink(fullFilePath);
		} catch (e) {
			this.logger.warn(`deleteFileEntity: could not unlink ${fullFilePath}: ${(e as Error).message}`);
		}
		await this.em.removeAndFlush(fileEntity);
		return true;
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
