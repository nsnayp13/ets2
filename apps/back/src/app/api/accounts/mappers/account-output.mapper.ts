import { Injectable } from '@nestjs/common';
import { AccountEntity } from '@ets/service';
import { AccountOutput } from '../account.output';

@Injectable()
export class AccountOutputMapper {
	entityToOutput(entity: AccountEntity): AccountOutput {
		const output = new AccountOutput();

		output.id = entity.id;
		output.email = entity.email || null;
		output.phone = entity.phone ? Number(entity.phone) : null;
		output.active = entity.active ?? undefined;
		output.apiEnabled = entity.apiEnabled ?? false;
		output.complexEnabled = entity.complexEnabled ?? false;
		output.hideCheap = entity.hideCheap ?? false;
		output.hideCheapValue = entity.hideCheapValue ?? 5000;
		output.onlyLimitedOffers = entity.onlyLimitedOffers ?? false;
		output.maxHitCount = entity.maxHitCount || null;
		output.minOrderSum = entity.minOrderSum || undefined;
		output.branchId = entity.branch?.id || undefined;
		output.contractorDefaultId = entity.contractorDefault?.id || undefined;
		output.dateCreate = entity.dateCreate || undefined;
		output.name = entity.name || undefined;
		output.secondName = entity.secondName || undefined;
		output.lastName = entity.lastName || undefined;
		output.discountId = entity.discountType?.id || undefined;

		return output;
	}
}
