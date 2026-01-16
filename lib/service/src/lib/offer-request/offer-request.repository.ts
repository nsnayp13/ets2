import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { OfferRequestEntity } from './offer-request.entity';
import { OfferRequestFilterType } from './offer-request.types';

/**
 * OfferRequest Repository
 *
 * @description Слой доступа к данным для OfferRequest.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class OfferRequestRepository extends EntityRepository<OfferRequestEntity> {
	private readonly logger = new Logger(OfferRequestRepository.name);

	/**
	 * Фильтрация OfferRequest по заданным критериям
	 *
	 * @param filter - Фильтр типа OfferRequestFilterType
	 * @returns Promise<OfferRequestEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: OfferRequestFilterType = {}): Promise<OfferRequestEntity[]> {
		const q: FilterQuery<OfferRequestEntity> = {};

		// Фильтр по ID
		if (filter.id) {
			q.id = filter.id;
		}

		// Фильтр по Account ID
		if (filter.accountId) {
			q.account = { id: filter.accountId } as any;
		}

		// Фильтр по Basket ID
		if (filter.basketId) {
			q.basket = { id: filter.basketId } as any;
		}

		// Фильтр по статусу
		if (filter.status) {
			q.status = filter.status;
		}

		return this.find(q);
	}
}
