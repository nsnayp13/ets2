import { Injectable } from '@nestjs/common';
import { DiscountBrandEntity } from '@ets/service';
import { DiscountBrandOutput } from './discount-brand.output';

@Injectable()
export class DiscountBrandOutputMapper {
	entityToOutput(entity: DiscountBrandEntity): DiscountBrandOutput {
		const output = new DiscountBrandOutput();

		output.id = entity.id;
		output.accountId = entity.account.id;
		output.brandId = entity.brand.id;
		output.discountId = entity.discount.id;
		output.active = entity.active;
		output.discountNewId = entity.discountNew?.id || undefined;

		return output;
	}
}
