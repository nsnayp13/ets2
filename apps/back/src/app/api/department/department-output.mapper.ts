import { Injectable } from '@nestjs/common';
import { DepartmentEntity } from '@ets/service';
import { DepartmentOutput } from './department.model';

@Injectable()
export class DepartmentOutputMapper {
	entityToOutput(entity: DepartmentEntity): DepartmentOutput {
		return {
			id: entity.id,
			title: entity.title,
		};
	}
}
