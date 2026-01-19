import { EntityRepository } from '@mikro-orm/postgresql';
import { BonusPersonEntity } from './bonus-person.entity';
import { BonusPersonFilterType } from './bonus-person.types';

export class BonusPersonRepository extends EntityRepository<BonusPersonEntity> {
	async filter(filter: BonusPersonFilterType): Promise<BonusPersonEntity[]> {
		const qb = this.createQueryBuilder('bonusPerson');

		if (filter.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.contactPersonIds?.length) {
			qb.andWhere({ contactPerson: { id: { $in: filter.contactPersonIds } } });
		}

		if (filter.phoneIds?.length) {
			qb.andWhere({ phone: { id: { $in: filter.phoneIds } } });
		}

		if (filter.approved !== undefined) {
			qb.andWhere({ approved: filter.approved });
		}

		return qb.getResultList();
	}
}
