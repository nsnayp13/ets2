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
		output.shortName = `${entity.lastName} ${entity.name[0]}.`;
		return output;
	}
}
