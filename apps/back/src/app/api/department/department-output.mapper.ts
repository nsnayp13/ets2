import { Injectable } from '@nestjs/common';
import { DepartmentEntity } from '@ets/service';
import { DepartmentOutput } from './department.output';

@Injectable()
export class DepartmentOutputMapper {
	entityToOutput(entity: DepartmentEntity): DepartmentOutput {
		return {
			id: entity.id,
			title: entity.title,
			address: entity.address,
			workTime: entity.workTime,
			telephone: entity.telephone,
			email: entity.email,
			map: entity.map,
			timezone: entity.timezone,
			warehouseCode: entity.warehouseCode,
			shortName: entity.shortName,
			linkYaMap: entity.linkYaMap,
			linkYaNavi: entity.linkYaNavi,
		};
	}
}
