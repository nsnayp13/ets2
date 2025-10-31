import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { HitEntity } from './hit.entity';
import { HitFilterType } from './hit.types';

/**
 * Hit Repository
 *
 * @description Слой доступа к данным для Hit.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class HitRepository extends EntityRepository<HitEntity> {
	private readonly logger = new Logger(HitRepository.name);

	/**
	 * Фильтрация Hit по заданным критериям
	 *
	 * @param filter - Фильтр типа HitFilterType
	 * @returns Promise<HitEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: HitFilterType = {}): Promise<HitEntity[]> {
		const q: FilterQuery<HitEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по Account IDs
		if (filter.accountIds && filter.accountIds.length > 0) {
			q.account = { $in: filter.accountIds };
		}

		// Фильтр по Product IDs
		if (filter.productIds && filter.productIds.length > 0) {
			q.product = { $in: filter.productIds };
		}

		// Фильтр по Client IDs (через JOIN с Account -> ClientAccount -> Client)
		if (filter.clientIds && filter.clientIds.length > 0) {
			q.account = { clientAccount: { client: { $in: filter.clientIds } } };
		}

		// Фильтр по периоду (dateCreate)
		if (filter.period && filter.period.length === 2) {
			const [from, to] = filter.period;
			q.dateCreate = { $gte: from, $lte: to } as any;
		}

		// Фильтр по наличию менеджера (isManager)
		if (filter.isManager !== undefined) {
			if (filter.isManager === true) {
				q.user = { $ne: null };
			} else {
				q.user = null;
			}
		}

		return this.find(q);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
