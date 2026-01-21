import { Injectable } from '@nestjs/common';
import { LoyaltyEntity } from '@ets/service';
import { LoyaltyOutput } from '../model/loyalty.output';

@Injectable()
export class LoyaltyOutputMapper {
	entityToOutput(entity: LoyaltyEntity): LoyaltyOutput {
		const output = new LoyaltyOutput();
		output.id = entity.id;
		output.companyId = entity.company.id;
		output.enabled = entity.enabled;
		return output;
	}
}
