import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { DepartmentEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class DepartmentDataLoader {
	private departmentLoader: DataLoader<number, DepartmentEntity | null>;

	constructor(private em: EntityManager) {
		this.departmentLoader = new DataLoader<number, DepartmentEntity | null>(
			async (departmentIds: readonly number[]) => {
				const departments = await this.em.find(DepartmentEntity, {
					id: { $in: [...departmentIds] },
				});

				const departmentMap = new Map(
					departments.map(department => [department.id, department]),
				);

				return departmentIds.map(id => departmentMap.get(id) || null);
			},
		);
	}

	department() {
		return this.departmentLoader;
	}
}
