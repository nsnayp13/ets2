import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { OfferRequestMessageEntity } from './offer-request-message.entity';
import { OfferRequestMessageFilterType } from './offer-request.types';

/**
 * OfferRequestMessage Repository
 *
 * @description Слой доступа к данным для OfferRequestMessage.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class OfferRequestMessageRepository extends EntityRepository<OfferRequestMessageEntity> {
	private readonly logger = new Logger(OfferRequestMessageRepository.name);

	/**
	 * Фильтрация OfferRequestMessage по заданным критериям
	 *
	 * @param filter - Фильтр типа OfferRequestMessageFilterType
	 * @returns Promise<OfferRequestMessageEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: OfferRequestMessageFilterType = {}): Promise<OfferRequestMessageEntity[]> {
		const q: FilterQuery<OfferRequestMessageEntity> = {};

		// Фильтр по ID
		if (filter.id) {
			q.id = filter.id;
		}

		// Фильтр по OfferRequest ID
		if (filter.offerRequestId) {
			q.offerRequest = { id: filter.offerRequestId } as any;
		}

		// Фильтр по Role
		if (filter.role) {
			q.role = filter.role;
		}

		// Фильтр по Attachment Type
		if (filter.attachmentType) {
			q.attachmentType = filter.attachmentType;
		}

		// Сортировка по дате создания (от старых к новым)
		return this.find(q, { orderBy: { dateCreate: 'ASC' } });
	}

	/**
	 * Получить последние N сообщений для проценки
	 *
	 * @param offerRequestId - ID проценки
	 * @param limit - Количество сообщений (по умолчанию 100)
	 * @returns Promise<OfferRequestMessageEntity[]> - Последние сообщения
	 */
	async getRecentMessages(
		offerRequestId: number,
		limit = 100,
	): Promise<OfferRequestMessageEntity[]> {
		return this.find(
			{ offerRequest: { id: offerRequestId } as any },
			{
				orderBy: { dateCreate: 'DESC' },
				limit,
			},
		);
	}
}
