import { Controller, Get, Param, Res, NotFoundException, Logger } from '@nestjs/common';
import { Response } from 'express';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { UserEntity } from '@ets/service';
import { FileService } from '../file/file.service';

/**
 * Контроллер для получения фото пользователя по accountId
 *
 * @description
 * Этот контроллер предназначен для обратной совместимости со старым сайтом.
 * Старый сайт использует URL вида: https://old.etsgroup.ru/img/14958.jpg
 * Apache2 перенаправляет такие запросы на api.etsgroup.ru/api/userImg/:id
 *
 * Контроллер:
 * 1. Принимает accountId в параметре :id
 * 2. Ищет пользователя по условию user.account.id = accountId
 * 3. Получает photoFile пользователя
 * 4. Читает файл с диска и возвращает его как изображение
 *
 * Использование:
 * - Публичный эндпоинт (без авторизации) для Apache2 редиректа
 * - Поддерживает старые ссылки на изображения пользователей
 * - Возвращает 404 если пользователь или фото не найдены
 */
@Controller('userImg')
export class UserImgController {
	private readonly logger = new Logger(UserImgController.name);

	constructor(
		private readonly em: EntityManager,
		private readonly fileService: FileService,
	) {}

	/**
	 * Получить фото пользователя по accountId
	 *
	 * @param id - accountId пользователя (из URL старого сайта)
	 * @param res - Express Response для отправки файла
	 * @returns Promise<void> - Отправляет файл напрямую в ответ
	 */
	@Get(':id')
	@CreateRequestContext()
	async getUserImage(@Param('id') id: string, @Res() res: Response): Promise<void> {
		try {
			// Парсим accountId из параметра
			const accountId = parseInt(id, 10);
			if (isNaN(accountId)) {
				throw new NotFoundException(`Invalid accountId: ${id}`);
			}

			// Ищем пользователя по account.id = accountId
			// Популируем photoFile для получения файла
			const user = await this.em.findOne(
				UserEntity,
				{ account: accountId },
				{ populate: ['photoFile'] },
			);

			if (!user) {
				this.logger.warn(`User not found for accountId: ${accountId}`);
				throw new NotFoundException(`User not found for accountId: ${accountId}`);
			}

			if (!user.photoFile) {
				this.logger.warn(`Photo not found for user id=${user.id}, accountId=${accountId}`);
				throw new NotFoundException(`Photo not found for accountId: ${accountId}`);
			}

			// Получаем файл как buffer
			const { buffer, mimeType } = await this.fileService.getFileBuffer(user.photoFile);

			// Устанавливаем заголовки для правильной отдачи изображения
			res.setHeader('Content-Type', mimeType);
			res.setHeader('Content-Length', buffer.length);
			// Кэширование на 1 день для оптимизации
			res.setHeader('Cache-Control', 'public, max-age=86400');

			// Отправляем файл
			res.send(buffer);
		} catch (error) {
			if (error instanceof NotFoundException) {
				throw error;
			}
			this.logger.error(
				`Failed to get user image for accountId ${id}: ${(error as Error).message}`,
				(error as Error).stack,
			);
			throw new NotFoundException(`Failed to get user image for accountId: ${id}`);
		}
	}
}
