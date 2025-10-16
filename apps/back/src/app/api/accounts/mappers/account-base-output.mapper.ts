import { Injectable } from '@nestjs/common';
import { AccountEntity } from '@ets/service';
import { AccountOutput } from '../account.output';

@Injectable()
export class AccountBaseOutputMapper {
	entityToOutput(entity: AccountEntity): AccountOutput {
		return {
			apiEnabled: entity.apiEnabled,
			complexEnabled: entity.complexEnabled,
			minOrderSum: entity.minOrderSum,
			id: entity.id,
			email: entity.email,
			active: entity.active ?? false,
		};
	}
}
