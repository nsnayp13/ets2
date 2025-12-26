import { Injectable } from '@nestjs/common';
import { CurrencyEntity } from '@ets/service';
import { CurrencyOutput } from '../model/currency.output';

@Injectable()
export class CurrencyOutputMapper {
	entityToOutput(entity: CurrencyEntity): CurrencyOutput {
		return {
			code: entity.code,
			name: entity.name,
			rate: Number(entity.rate),
			dt: entity.dt,
			currencyCode: entity.currencyCode,
		};
	}
}
