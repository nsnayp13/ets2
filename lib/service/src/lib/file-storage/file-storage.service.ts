import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { CoreConfig } from '@ets/config';

/**
 * FileStorage Service
 *
 * @description Сервис для сохранения и удаления файлов (аудио/изображения).
 * Сохраняет файлы локально в директорию nas/media/offer-requests/
 */
@Injectable()
export class FileStorageService {
	private readonly logger = new Logger(FileStorageService.name);
	private readonly baseDir = path.join(process.cwd(), 'nas', 'media', 'offer-requests');
	private readonly baseUrl: string;

	constructor(private readonly coreConfig: CoreConfig) {
		// Формируем полный URL с адресом бэкенда
		const backendUrl = `http://localhost:${this.coreConfig.portBack}`;
		this.baseUrl = `${backendUrl}/media/offer-requests`;

		this.logger.log(`FileStorage base URL: ${this.baseUrl}`);

		// Создаем директории при инициализации
		this.ensureDirectoriesExist().catch(err => {
			this.logger.error(`Failed to create directories: ${err.message}`);
		});
	}

	/**
	 * Создание необходимых директорий
	 */
	private async ensureDirectoriesExist(): Promise<void> {
		const dirs = [
			this.baseDir,
			path.join(this.baseDir, 'audio'),
			path.join(this.baseDir, 'images'),
		];

		for (const dir of dirs) {
			try {
				await fs.access(dir);
			} catch {
				await fs.mkdir(dir, { recursive: true });
				this.logger.log(`Created directory: ${dir}`);
			}
		}
	}

	/**
	 * Сохранение файла
	 *
	 * @param buffer - Буфер с данными файла
	 * @param type - Тип файла ('audio' | 'image')
	 * @param extension - Расширение файла (например, 'mp3', 'jpg')
	 * @returns Promise<string> - URL файла для сохранения в БД
	 */
	async saveFile(buffer: Buffer, type: 'audio' | 'image', extension: string): Promise<string> {
		// Генерируем уникальное имя файла
		const filename = `${uuidv4()}.${extension}`;
		const subDir = type === 'audio' ? 'audio' : 'images';
		const filePath = path.join(this.baseDir, subDir, filename);

		try {
			await fs.writeFile(filePath, buffer);
			const url = `${this.baseUrl}/${subDir}/${filename}`;
			this.logger.log(`Saved file: ${url}`);
			return url;
		} catch (error) {
			this.logger.error(`Failed to save file: ${error.message}`);
			throw new Error(`Failed to save file: ${error.message}`);
		}
	}

	/**
	 * Удаление файла
	 *
	 * @param url - URL файла (например, '/media/offer-requests/images/uuid.jpg')
	 * @returns Promise<void>
	 */
	async deleteFile(url: string): Promise<void> {
		if (!url || !url.startsWith(this.baseUrl)) {
			this.logger.warn(`Invalid URL for deletion: ${url}`);
			return;
		}

		// Извлекаем относительный путь из URL
		const relativePath = url.replace(this.baseUrl, '');
		const filePath = path.join(this.baseDir, relativePath);

		try {
			await fs.unlink(filePath);
			this.logger.log(`Deleted file: ${url}`);
		} catch (error) {
			// Не выбрасываем ошибку, если файл не найден
			if (error.code === 'ENOENT') {
				this.logger.warn(`File not found for deletion: ${url}`);
			} else {
				this.logger.error(`Failed to delete file: ${error.message}`);
			}
		}
	}

	/**
	 * Получение расширения файла из MIME типа
	 *
	 * @param mimeType - MIME тип (например, 'audio/mpeg', 'image/jpeg')
	 * @returns string - Расширение файла (например, 'mp3', 'jpg')
	 */
	getExtensionFromMimeType(mimeType: string): string {
		const mimeMap: Record<string, string> = {
			// Audio
			'audio/mpeg': 'mp3',
			'audio/mp3': 'mp3',
			'audio/wav': 'wav',
			'audio/wave': 'wav',
			'audio/ogg': 'ogg',
			'audio/webm': 'webm',
			'audio/mp4': 'm4a',
			// Images
			'image/jpeg': 'jpg',
			'image/jpg': 'jpg',
			'image/png': 'png',
			'image/gif': 'gif',
			'image/webp': 'webp',
			'image/svg+xml': 'svg',
		};

		return mimeMap[mimeType.toLowerCase()] || 'bin';
	}

	/**
	 * Валидация размера файла
	 *
	 * @param buffer - Буфер файла
	 * @param type - Тип файла
	 * @returns boolean - true если размер допустимый
	 */
	validateFileSize(buffer: Buffer, type: 'audio' | 'image'): boolean {
		const maxSizes = {
			audio: 10 * 1024 * 1024, // 10 MB для аудио
			image: 5 * 1024 * 1024, // 5 MB для изображений
		};

		const maxSize = maxSizes[type];
		if (buffer.length > maxSize) {
			this.logger.warn(
				`File size ${buffer.length} exceeds maximum ${maxSize} for type ${type}`,
			);
			return false;
		}

		return true;
	}

	/**
	 * Загрузить файл по URL
	 *
	 * @param url - URL файла (например, '/media/offer-requests/images/uuid.jpg')
	 * @returns Promise<Buffer> - Буфер с данными файла
	 */
	async loadFile(url: string): Promise<Buffer> {
		if (!url || !url.startsWith(this.baseUrl)) {
			throw new Error(`Invalid URL: ${url}`);
		}

		// Извлекаем относительный путь из URL
		const relativePath = url.replace(this.baseUrl, '');
		const filePath = path.join(this.baseDir, relativePath);

		try {
			const buffer = await fs.readFile(filePath);
			return buffer;
		} catch (error) {
			this.logger.error(`Failed to load file: ${error.message}`);
			throw new Error(`Failed to load file: ${error.message}`);
		}
	}
}
