import { Injectable } from '@nestjs/common';
import { BonusPersonBrandRateEntity } from '@ets/service';
import { OzonBrandRateOutput } from '../model/ozon-brand-rate.output';

@Injectable()
export class OzonBrandRateOutputMapper {
	entityToOutput(
		entity: BonusPersonBrandRateEntity,
		bonusPersonId?: number,
	): OzonBrandRateOutput {
		const output = new OzonBrandRateOutput();
		output.id = entity.id;
		// Используем переданный bonusPersonId или получаем из Reference (доступ к .id не вызывает запрос)
		output.bonusPersonId = bonusPersonId ?? entity.bonusPerson.id;
		output.brandId = entity.brand.id;
		output.rate = entity.rate;
		return output;
	}
}
