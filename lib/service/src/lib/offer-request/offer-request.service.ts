import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { OfferRequestEntity } from './offer-request.entity';
import { OfferRequestItemEntity } from './offer-request-item.entity';
import { OfferRequestMessageEntity } from './offer-request-message.entity';
import { OfferRequestRepository } from './offer-request.repository';
import { OfferRequestItemRepository } from './offer-request-item.repository';
import { OfferRequestMessageRepository } from './offer-request-message.repository';
import {
	CreateOfferRequestType,
	UpdateOfferRequestType,
	CreateOfferRequestItemType,
	CreateOfferRequestMessageType,
	OfferRequestFilterType,
	UpdateOfferRequestItemType,
	OfferRequestStatus,
	AttachmentType,
} from './offer-request.types';
import { AccountEntity } from '../account/account.entity';
import { UserEntity } from '../user/user.entity';
import { BasketEntity } from '../order/basket.entity';
import { ProductEntity } from '../product/product.entity';
import { HitEntity } from '../hit/hit.entity';
import { ItemEntity } from '../item/item.entity';
import { ItemStatusEntity } from '../item/item-status.entity';

/**
 * OfferRequest Service
 *
 * @description Бизнес-логика для работы с проценками (offer requests).
 * Оркестрирует Repository и популирует связи при необходимости.
 */
@Injectable()
export class OfferRequestService {
	private readonly logger = new Logger(OfferRequestService.name);

	constructor(
		private readonly offerRequestRepo: OfferRequestRepository,
		private readonly offerRequestItemRepo: OfferRequestItemRepository,
		private readonly offerRequestMessageRepo: OfferRequestMessageRepository,
		private readonly em: EntityManager,
	) {}

	/**
	 * Создание новой проценки с автоматическим созданием корзины
	 *
	 * @param data - Данные для создания проценки
	 * @returns Promise<OfferRequestEntity> - Созданная проценка
	 */
	async create(data: CreateOfferRequestType): Promise<OfferRequestEntity> {
		const account = await this.em.findOne(AccountEntity, data.accountId);
		if (!account) {
			throw new NotFoundException(`Account with ID ${data.accountId} not found`);
		}

		const user = await this.em.findOne(UserEntity, data.userId);
		if (!user) {
			throw new NotFoundException(`User with ID ${data.userId} not found`);
		}

		// Создаем новую корзину для проценки
		const basket = this.em.create(BasketEntity, {
			account,
			title: data.title ? `Корзина: ${data.title}` : 'Корзина проценки',
			active: false, // Корзина проценки не является активной корзиной пользователя
			visible: true,
		});

		// Создаем проценку
		const offerRequest = this.em.create(OfferRequestEntity, {
			title: data.title,
			account,
			user,
			basket,
			status: OfferRequestStatus.DRAFT,
		});

		await this.em.persistAndFlush([basket, offerRequest]);

		this.logger.log(
			`Created offer request ${offerRequest.id} with basket ${basket.id} by user ${user.id}`,
		);

		return offerRequest;
	}

	/**
	 * Получение проценки по ID
	 *
	 * @param id - ID проценки
	 * @returns Promise<OfferRequestEntity | null> - Проценка или null
	 */
	async getById(id: number): Promise<OfferRequestEntity | null> {
		const offerRequest = await this.offerRequestRepo.findOne(id);
		if (!offerRequest) {
			return null;
		}

		// Популируем связи
		await this.em.populate(offerRequest, ['account', 'basket', 'items', 'messages']);

		return offerRequest;
	}

	/**
	 * Получение списка проценок по фильтру
	 *
	 * @param filter - Фильтр для поиска
	 * @returns Promise<OfferRequestEntity[]> - Список проценок
	 */
	async filter(filter: OfferRequestFilterType): Promise<OfferRequestEntity[]> {
		const offerRequests = await this.offerRequestRepo.filter(filter);

		// Популируем базовые связи
		if (offerRequests.length > 0) {
			await this.em.populate(offerRequests, ['account', 'basket']);
		}

		return offerRequests;
	}

	/**
	 * Обновление проценки
	 *
	 * @param id - ID проценки
	 * @param data - Данные для обновления
	 * @returns Promise<OfferRequestEntity> - Обновленная проценка
	 */
	async update(id: number, data: UpdateOfferRequestType): Promise<OfferRequestEntity> {
		const offerRequest = await this.offerRequestRepo.findOneOrFail(id);

		// Обновляем только переданные поля
		if (data.title !== undefined) {
			offerRequest.title = data.title;
		}
		if (data.status !== undefined) {
			offerRequest.status = data.status;
		}

		// Обновляем дату модификации
		offerRequest.dateModified = new Date();

		await this.em.flush();

		this.logger.log(`Updated offer request ${id}`);

		return offerRequest;
	}

	/**
	 * Удаление проценки
	 *
	 * @param id - ID проценки
	 * @returns Promise<boolean> - true если удалено успешно
	 */
	async delete(id: number): Promise<boolean> {
		const offerRequest = await this.offerRequestRepo.findOne(id);
		if (!offerRequest) {
			return false;
		}

		await this.em.removeAndFlush(offerRequest);

		this.logger.log(`Deleted offer request ${id}`);

		return true;
	}

	/**
	 * Добавление товара в проценку
	 *
	 * @param data - Данные для добавления товара
	 * @returns Promise<OfferRequestItemEntity> - Добавленный товар
	 */
	async addItem(data: CreateOfferRequestItemType): Promise<OfferRequestItemEntity> {
		const offerRequest = await this.offerRequestRepo.findOneOrFail(data.offerRequestId);
		const product = await this.em.findOneOrFail(ProductEntity, data.productId);
		const hit = await this.em.findOneOrFail(HitEntity, data.hitId);

		const item = this.em.create(OfferRequestItemEntity, {
			offerRequest,
			product,
			hit,
			quantity: data.quantity,
			order: data.order ?? 0,
		});

		await this.em.persistAndFlush(item);

		// Обновляем дату модификации проценки
		offerRequest.dateModified = new Date();
		await this.em.flush();

		this.logger.log(
			`Added item ${item.id} to offer request ${data.offerRequestId} (product: ${data.productId}, hit: ${data.hitId})`,
		);

		return item;
	}

	/**
	 * Обновление товара в проценке
	 *
	 * @param id - ID товара
	 * @param data - Данные для обновления
	 * @returns Promise<OfferRequestItemEntity> - Обновленный товар
	 */
	async updateItem(
		id: number,
		data: UpdateOfferRequestItemType,
	): Promise<OfferRequestItemEntity> {
		const item = await this.offerRequestItemRepo.findOneOrFail(id, {
			populate: ['offerRequest'],
		});

		if (data.quantity !== undefined) {
			item.quantity = data.quantity;
		}
		if (data.order !== undefined) {
			item.order = data.order;
		}

		await this.em.flush();

		// Обновляем дату модификации проценки
		item.offerRequest.dateModified = new Date();
		await this.em.flush();

		this.logger.log(`Updated item ${id}`);

		return item;
	}

	/**
	 * Удаление товара из проценки
	 *
	 * @param id - ID товара
	 * @returns Promise<boolean> - true если удалено успешно
	 */
	async removeItem(id: number): Promise<boolean> {
		const item = await this.offerRequestItemRepo.findOne(id, {
			populate: ['offerRequest', 'offerRequest.basket', 'hit'],
		});
		if (!item) {
			return false;
		}

		const offerRequestId = item.offerRequest.id;
		const basketId = item.offerRequest.basket?.id;
		const hitId = item.hit?.id;

		// Удаляем товары из корзины по basketId и hitId
		if (basketId && hitId) {
			try {
				// Получаем статус 'B.' для товаров в корзине
				const basketStatus = await this.em.findOne(ItemStatusEntity, { code: 'B.' });

				if (basketStatus) {
					// Находим все товары в корзине с данным basketId и hitId
					const itemRepo = this.em.getRepository(ItemEntity);
					const basketItems = await itemRepo.find(
						{
							basket: { id: basketId },
							hit: { id: hitId },
							status: basketStatus,
						},
						{ populate: ['basket', 'hit', 'status'] },
					);

					if (basketItems.length > 0) {
						// Удаляем все найденные товары из корзины
						await this.em.removeAndFlush(basketItems);
						this.logger.log(
							`Removed ${basketItems.length} basket item(s) for basketId=${basketId}, hitId=${hitId}`,
						);
					}
				}
			} catch (error) {
				this.logger.error(
					`Failed to remove basket items for basketId=${basketId}, hitId=${hitId}: ${error.message}`,
				);
				// Продолжаем удаление товара из проценки даже если удаление из корзины не удалось
			}
		}

		await this.em.removeAndFlush(item);

		// Обновляем дату модификации проценки
		const offerRequest = await this.offerRequestRepo.findOne(offerRequestId);
		if (offerRequest) {
			offerRequest.dateModified = new Date();
			await this.em.flush();
		}

		this.logger.log(`Removed item ${id} from offer request ${offerRequestId}`);

		return true;
	}

	/**
	 * Добавление сообщения в чат проценки
	 *
	 * @param data - Данные для добавления сообщения
	 * @returns Promise<OfferRequestMessageEntity> - Добавленное сообщение
	 */
	async addMessage(data: CreateOfferRequestMessageType): Promise<OfferRequestMessageEntity> {
		const offerRequest = await this.offerRequestRepo.findOneOrFail(data.offerRequestId);

		const message = this.em.create(OfferRequestMessageEntity, {
			offerRequest,
			role: data.role,
			content: data.content,
			attachmentType: data.attachmentType ?? AttachmentType.NONE,
			attachmentUrl: data.attachmentUrl,
		});

		await this.em.persistAndFlush(message);

		// Обновляем дату модификации проценки
		offerRequest.dateModified = new Date();
		await this.em.flush();

		this.logger.log(`Added message ${message.id} to offer request ${data.offerRequestId}`);

		return message;
	}

	/**
	 * Получение сообщений проценки (для фронта - хронологический порядок)
	 *
	 * @param offerRequestId - ID проценки
	 * @param limit - Ограничение количества (по умолчанию 1000)
	 * @returns Promise<OfferRequestMessageEntity[]> - Список сообщений в хронологическом порядке
	 */
	async getMessages(offerRequestId: number, limit = 1000): Promise<OfferRequestMessageEntity[]> {
		this.logger.log(
			`[OfferRequestService] Getting messages for offer request ${offerRequestId}, limit: ${limit}`,
		);
		const messages = await this.offerRequestMessageRepo.getRecentMessages(
			offerRequestId,
			limit,
		);
		this.logger.log(
			`[OfferRequestService] Found ${messages.length} messages for offer request ${offerRequestId}`,
		);
		// Популируем offerRequest для доступа к id через Reference
		if (messages.length > 0) {
			await this.em.populate(messages, ['offerRequest']);
		}
		return messages;
	}

	/**
	 * Получение последних сообщений для GPT (отсортированы по ID DESC)
	 *
	 * @param offerRequestId - ID проценки
	 * @param limit - Ограничение количества (по умолчанию 10)
	 * @returns Promise<OfferRequestMessageEntity[]> - Последние сообщения, отсортированные по ID DESC
	 */
	async getMessagesForGPT(
		offerRequestId: number,
		limit = 10,
	): Promise<OfferRequestMessageEntity[]> {
		return this.offerRequestMessageRepo.getRecentMessagesForGPT(offerRequestId, limit);
	}

	/**
	 * Обновление сообщения
	 *
	 * @param id - ID сообщения
	 * @param data - Данные для обновления
	 * @returns Promise<OfferRequestMessageEntity> - Обновленное сообщение
	 */
	async updateMessage(
		id: number,
		data: { content?: string },
	): Promise<OfferRequestMessageEntity> {
		const message = await this.offerRequestMessageRepo.findOneOrFail(id, {
			populate: ['offerRequest'],
		});

		if (data.content !== undefined) {
			message.content = data.content;
		}

		await this.em.flush();

		// Обновляем дату модификации проценки
		message.offerRequest.dateModified = new Date();
		await this.em.flush();

		this.logger.log(`Updated message ${id}`);

		return message;
	}

	/**
	 * Получение сообщения по ID
	 *
	 * @param id - ID сообщения
	 * @returns Promise<OfferRequestMessageEntity | null> - Сообщение или null если не найдено
	 */
	async getMessageById(id: number): Promise<OfferRequestMessageEntity | null> {
		const message = await this.offerRequestMessageRepo.findOne(id, {
			populate: ['offerRequest'],
		});
		return message || null;
	}

	/**
	 * Получение товаров проценки
	 *
	 * @param offerRequestId - ID проценки
	 * @returns Promise<OfferRequestItemEntity[]> - Список товаров
	 */
	async getItems(offerRequestId: number): Promise<OfferRequestItemEntity[]> {
		const items = await this.offerRequestItemRepo.filter({ offerRequestId });

		// Популируем связи для товаров
		if (items.length > 0) {
			await this.em.populate(items, ['product', 'product.brand', 'hit']);
		}

		return items;
	}
}
