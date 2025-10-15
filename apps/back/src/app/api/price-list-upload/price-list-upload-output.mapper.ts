import { Injectable } from '@nestjs/common';
import { PriceListUploadEntity } from '@ets/service';
import { PriceListUploadOutput } from './price-list-upload.output';

@Injectable()
export class PriceListUploadOutputMapper {
	entityToOutput(entity: PriceListUploadEntity): PriceListUploadOutput {
		return {
			id: entity.id,
			originalRowNumber: entity.originalRowNumber,
			filename: entity.filename,
			status: entity.status,
			dateCreate: entity.dateCreate,
			dateUpdate: entity.dateUpdate,
			...(entity.user?.id ? { user: { id: entity.user?.id } } : undefined),
		};
	}
}
