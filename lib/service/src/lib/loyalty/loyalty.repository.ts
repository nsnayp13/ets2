import { EntityRepository } from '@mikro-orm/postgresql';
import { LoyaltyEntity } from './loyalty.entity';
import { LoyaltyFilterType } from './loyalty.types';

export class LoyaltyRepository extends EntityRepository<LoyaltyEntity> {
	async filter(filter: LoyaltyFilterType): Promise<LoyaltyEntity[]> {
		const qb = this.createQueryBuilder('loyalty');

		if (filter.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.companyIds?.length) {
			qb.andWhere({ company: { id: { $in: filter.companyIds } } });
		}

		if (filter.enabled !== undefined) {
			qb.andWhere({ enabled: filter.enabled });
		}

		return qb.getResultList();
	}
}
