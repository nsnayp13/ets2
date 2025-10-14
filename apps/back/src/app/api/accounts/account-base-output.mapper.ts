import { Injectable } from '@nestjs/common';
import { AccountEntity } from '@ets/service';
import { AccountBase } from './model/account-base.model';

@Injectable()
export class AccountBaseOutputMapper {
	entityToOutput(entity: AccountEntity): AccountBase {
		return {
			id: entity.id,
			email: entity.email,
			active: entity.active ?? false,
		};
	}
}
