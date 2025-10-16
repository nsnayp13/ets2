import { EntityRepository } from '@mikro-orm/postgresql';
import { PriceListEntity } from './price-list.entity';
import { PriceListFilterType } from './pricelist.interface';

export class PriceListRepository extends EntityRepository<PriceListEntity> {
	async filter(filter: PriceListFilterType): Promise<PriceListEntity[]> {
		const where: any = {};

		if (filter.ids?.length) {
			where.id = { $in: filter.ids };
		}

		if (filter.departmentId) {
			where.department = filter.departmentId;
		}

		if (filter.typeId) {
			where.type = filter.typeId;
		}

		if (filter.status) {
			where.status = filter.status;
		}

		return this.find(where);
	}
}
