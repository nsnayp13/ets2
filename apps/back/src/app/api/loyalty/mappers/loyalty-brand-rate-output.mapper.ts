import { Injectable } from '@nestjs/common';
import { LoyaltyBrandRateEntity } from '@ets/service';
import { LoyaltyBrandRateOutput } from '../model/loyalty-brand-rate.output';

@Injectable()
export class LoyaltyBrandRateOutputMapper {
	entityToOutput(entity: LoyaltyBrandRateEntity, loyaltyId?: number): LoyaltyBrandRateOutput {
		const output = new LoyaltyBrandRateOutput();
		output.id = entity.id;
		// Используем переданный loyaltyId или получаем из Reference (доступ к .id не вызывает запрос)
		output.loyaltyId = loyaltyId ?? entity.loyalty.id;
		output.brandId = entity.brand.id;
		output.rate = entity.rate;
		return output;
	}
}
