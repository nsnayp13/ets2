import { EntityRepository, QueryOrder } from '@mikro-orm/core';
import { StoRepairJobEntity } from './sto-repair-job.entity';

export class StoRepairJobRepository extends EntityRepository<StoRepairJobEntity> {
	async findBoardJobs(): Promise<StoRepairJobEntity[]> {
		return this.find(
			{},
			{
				populate: ['createdBy', 'stages', 'stages.post'],
				orderBy: {
					dateCreate: QueryOrder.DESC,
					id: QueryOrder.DESC,
				},
			},
		);
	}
}
