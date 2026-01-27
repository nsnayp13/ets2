import { Injectable } from '@nestjs/common';
import { DepartmentMapEntity } from '@ets/service';
import { DepartmentMapOutput } from '../model/department-map.output';

@Injectable()
export class DepartmentMapOutputMapper {
	entityToOutput(entity: DepartmentMapEntity): DepartmentMapOutput {
		return {
			id: entity.id,
			fromId: entity.from.id,
			toId: entity.to.id,
			srok: entity.srok,
			coef: entity.coef,
			airTimeframe: entity.airTimeframe ?? null,
			airPrice: entity.airPrice ?? null,
			active: entity.active,
			airActive: entity.airActive,
		};
	}
}
