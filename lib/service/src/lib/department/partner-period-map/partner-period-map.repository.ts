import { EntityRepository } from '@mikro-orm/postgresql';
import { PartnerPeriodMapEntity } from './partner-period-map.entity';
import { PartnerPeriodMapFilterType } from './partner-period-map.types';

export class PartnerPeriodMapRepository extends EntityRepository<PartnerPeriodMapEntity> {
	async filter(filter: PartnerPeriodMapFilterType): Promise<PartnerPeriodMapEntity[]> {
		const qb = this.createQueryBuilder('ppm');

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.periodTypeId != null) {
			qb.andWhere({ periodType: { id: filter.periodTypeId } });
		}

		if (filter.fromId != null) {
			qb.andWhere({ from: { id: filter.fromId } });
		}

		if (filter.toId != null) {
			qb.andWhere({ to: { id: filter.toId } });
		}

		if (filter.fromIds && filter.fromIds.length > 0) {
			qb.andWhere({ from: { id: { $in: filter.fromIds } } });
		}

		if (filter.toIds && filter.toIds.length > 0) {
			qb.andWhere({ to: { id: { $in: filter.toIds } } });
		}

		return qb.getResultList();
	}
}
