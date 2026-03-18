import { Injectable } from '@nestjs/common';
import { BonusPersonDepartmentEntity } from '@ets/service';
import { OzonDepartmentOutput } from '../model/ozon-department.output';

@Injectable()
export class OzonDepartmentOutputMapper {
	entityToOutput(
		entity: BonusPersonDepartmentEntity,
		bonusPersonId?: number,
	): OzonDepartmentOutput {
		const output = new OzonDepartmentOutput();
		output.id = entity.id;
		// Используем переданный bonusPersonId или получаем из Reference (доступ к .id не вызывает запрос)
		output.bonusPersonId = bonusPersonId ?? entity.bonusPerson.id;
		output.departmentId = entity.department.id;
		return output;
	}
}
