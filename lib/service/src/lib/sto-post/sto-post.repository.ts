import { EntityRepository, QueryOrder } from '@mikro-orm/core';
import { StoPostEntity } from './sto-post.entity';

export class StoPostRepository extends EntityRepository<StoPostEntity> {
	async findActiveOrdered(): Promise<StoPostEntity[]> {
		return this.find(
			{ isActive: true },
			{
				orderBy: {
					sortOrder: QueryOrder.ASC,
					id: QueryOrder.ASC,
				},
			},
		);
	}
}
