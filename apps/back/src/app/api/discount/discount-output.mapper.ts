import { Injectable } from '@nestjs/common';
import { DiscountEntity } from '@ets/service';
import { DiscountOutput } from './discount.output';

@Injectable()
export class DiscountOutputMapper {
	entityToOutput(entity: DiscountEntity): DiscountOutput {
		const output = new DiscountOutput();

		output.id = entity.id;
		output.name = entity.name || undefined;
		output.coef = entity.coef || undefined;
		output.s = entity.s || undefined;

		return output;
	}
}
