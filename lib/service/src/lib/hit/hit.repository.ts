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
		const { anchorHitId, ...plainFilter } = filter;
		const q: FilterQuery<HitEntity> = {};

		// Фильтр по ID
		if (plainFilter.ids && plainFilter.ids.length > 0) {
			q.id = { $in: plainFilter.ids };
		}

		// Фильтр по Account IDs
		if (plainFilter.accountIds && plainFilter.accountIds.length > 0) {
			q.account = { $in: plainFilter.accountIds };
		}

		// Фильтр по Product IDs
		if (plainFilter.productIds && plainFilter.productIds.length > 0) {
			q.product = { $in: plainFilter.productIds };
		}

		// Фильтр по Client IDs (через JOIN с Account -> ClientAccount -> Client)
		if (plainFilter.clientIds && plainFilter.clientIds.length > 0) {
			q.account = { clientAccount: { client: { $in: plainFilter.clientIds } } };
		}

		// Фильтр по периоду (dateCreate)
		if (plainFilter.period && plainFilter.period.length === 2) {
			const [from, to] = plainFilter.period;
			q.dateCreate = { $gte: from, $lte: to } as any;
		}

		// Фильтр по наличию менеджера (isManager)
		if (plainFilter.isManager !== undefined) {
			if (plainFilter.isManager === true) {
				q.user = { $ne: null };
			} else {
				q.user = null;
			}
		}

		if (anchorHitId !== undefined) {
			const anchorHit = await this.findOne({ id: anchorHitId });

			if (!anchorHit) {
				this.logger.warn(
					`Anchor hit with id ${anchorHitId} not found. Returning empty result.`,
				);
				return [];
			}

			const startOfDay = new Date(anchorHit.dateCreate);
			startOfDay.setHours(0, 0, 0, 0);

			const endOfDay = new Date(anchorHit.dateCreate);
			endOfDay.setHours(23, 59, 59, 999);

			q.account = anchorHit.account;
			q.dateCreate = { $gte: startOfDay, $lte: endOfDay } as any;
		}

		return this.find(q);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
