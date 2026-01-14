import { EntityRepository } from '@mikro-orm/postgresql';
import { MeetingEntity } from './meeting.entity';
import { MeetingFilterType } from './meeting.types';

/**
 * Meeting Repository
 *
 * @description Слой доступа к данным для Meeting.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class MeetingRepository extends EntityRepository<MeetingEntity> {
	/**
	 * Фильтрация Meeting по заданным критериям
	 *
	 * @param filter - Фильтр типа MeetingFilterType
	 * @returns Promise<MeetingEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: MeetingFilterType = {}): Promise<MeetingEntity[]> {
		const qb = this.createQueryBuilder('meeting');

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.clientIds && filter.clientIds.length > 0) {
			qb.andWhere({ client: { id: { $in: filter.clientIds } } });
		}

		if (filter.addressIds && filter.addressIds.length > 0) {
			qb.andWhere({ address: { id: { $in: filter.addressIds as any } } });
		}

		if (filter.userIds && filter.userIds.length > 0) {
			qb.andWhere({ user: { id: { $in: filter.userIds } } });
		}

		if (filter.date) {
			qb.andWhere({ date: filter.date });
		}

		if (filter.period && filter.period.length === 2) {
			const [from, to] = filter.period;
			if (from && to) {
				qb.andWhere({ dateCreate: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ dateCreate: { $gte: from } });
			} else if (to) {
				qb.andWhere({ dateCreate: { $lte: to } });
			}
		}

		if (filter.fileIds && filter.fileIds.length > 0) {
			qb.andWhere({ fileIds: { $overlap: filter.fileIds } });
		}

		return qb.getResultList();
	}

	/**
	 * Поиск встречи по ID
	 *
	 * @param id - ID встречи
	 * @returns Promise<MeetingEntity | null> - Найденная встреча или null
	 */
	async findById(id: number): Promise<MeetingEntity | null> {
		return this.findOne({ id });
	}
}
