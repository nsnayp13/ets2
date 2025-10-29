import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { HitOfferEntity } from './hit-offer.entity';
import { HitOfferFilterType } from './hit-offer.types';

/**
 * HitOffer Repository
 *
 * @description Слой доступа к данным для HitOffer.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class HitOfferRepository extends EntityRepository<HitOfferEntity> {
	private readonly logger = new Logger(HitOfferRepository.name);

	/**
	 * Фильтрация HitOffer по заданным критериям
	 *
	 * @param filter - Фильтр типа HitOfferFilterType
	 * @returns Promise<HitOfferEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: HitOfferFilterType = {}): Promise<HitOfferEntity[]> {
		const q: FilterQuery<HitOfferEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по Hit IDs
		if (filter.hitIds && filter.hitIds.length > 0) {
			q.hit = { $in: filter.hitIds };
		}

		// Фильтр по Offer IDs
		if (filter.offerIds && filter.offerIds.length > 0) {
			q.offer = { $in: filter.offerIds };
		}

		return this.find(q);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
