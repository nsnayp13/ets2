import { Injectable } from '@nestjs/common';
import { PriceTypeEntity } from '@ets/service';
import { PriceTypeOutput } from '../model/price-type.output';

@Injectable()
export class PriceTypeOutputMapper {
	entityToOutput(entity: PriceTypeEntity): PriceTypeOutput {
		return {
			id: entity.id,
			name: entity.name || undefined,
			visible: entity.visible,
		};
	}
}
