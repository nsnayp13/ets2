import { Injectable } from '@nestjs/common';
import { UserEntity } from '@ets/service';
import { UserBaseOutput } from '../model/user-base.output';

@Injectable()
export class UserBaseOutputMapper {
	entityToOutput(entity: UserEntity): UserBaseOutput {
		const output = new UserBaseOutput();

		// Базовые поля
		output.id = entity.id;
		output.name = entity.name || '';

		output.lastName = entity.lastName || undefined;

		// Формирование shortName с проверками на пустые значения
		if (entity.lastName && entity.name && entity.name.length > 0) {
			output.shortName = `${entity.lastName} ${entity.name[0]}.`;
		} else {
			output.shortName = undefined;
		}

		return output;
	}
}
