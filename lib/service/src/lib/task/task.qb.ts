import { Injectable } from '@nestjs/common';
import { EntityManager, QueryBuilder } from '@mikro-orm/postgresql';
import { TaskEntity } from './task.entity';
import { TaskFilterParams } from './task.service';
import { startOfDay, endOfDay } from '../utils/date.utils';

@Injectable()
export class TaskQb {
	qb: QueryBuilder<TaskEntity>;

	constructor(private readonly em: EntityManager) {}

	create(): TaskQb {
		this.qb = this.em.createQueryBuilder(TaskEntity);
		return this;
	}

	joinClient(_select = true): this {
		// if (select) {
		//   this.qb.leftJoinAndSelect('realizationProducts', 'realizationProducts');
		// } else {
		//   this.qb.leftJoin('realizationProducts', 'realizationProducts');
		// }
		return this;
	}

	async findByParams(params: TaskFilterParams): Promise<TaskQb> {
		const { period } = params; // responsible

		if (period) {
			this.qb.andWhere({
				dateCreate: {
					$gte: startOfDay(period[0]),
					$lte: endOfDay(period[1]),
				},
			});
		}

		return this;
	}
}
