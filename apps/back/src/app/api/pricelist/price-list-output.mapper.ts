import { Injectable } from '@nestjs/common';
import { PriceListEntity } from '@ets/service';
import { PriceListOutput } from './model/price-list.output';

@Injectable()
export class PriceListOutputMapper {
	entityToOutput(entity: PriceListEntity): PriceListOutput {
		return {
			id: entity.id,
			// originalRowNumber: entity.originalRowNumber,
			// filename: entity.filename,
			// status: entity.status,
			// dateCreate: entity.dateCreate,
			// dateUpdate: entity.dateUpdate,
			// user: { id: entity.user?.id },
		};
	}
}
