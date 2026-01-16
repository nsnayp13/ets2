import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { OfferRequestItemEntity } from './offer-request-item.entity';
import { OfferRequestItemFilterType } from './offer-request.types';

/**
 * OfferRequestItem Repository
 *
 * @description Слой доступа к данным для OfferRequestItem.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class OfferRequestItemRepository extends EntityRepository<OfferRequestItemEntity> {
	private readonly logger = new Logger(OfferRequestItemRepository.name);

	/**
	 * Фильтрация OfferRequestItem по заданным критериям
	 *
	 * @param filter - Фильтр типа OfferRequestItemFilterType
	 * @returns Promise<OfferRequestItemEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: OfferRequestItemFilterType = {}): Promise<OfferRequestItemEntity[]> {
		const q: FilterQuery<OfferRequestItemEntity> = {};

		// Фильтр по ID
		if (filter.id) {
			q.id = filter.id;
		}

		// Фильтр по OfferRequest ID
		if (filter.offerRequestId) {
			q.offerRequest = { id: filter.offerRequestId } as any;
		}

		// Фильтр по Product ID
		if (filter.productId) {
			q.product = { id: filter.productId } as any;
		}

		// Фильтр по Hit ID
		if (filter.hitId) {
			q.hit = { id: filter.hitId } as any;
		}

		// Сортировка по порядку
		return this.find(q, { orderBy: { order: 'ASC' } });
	}
}
