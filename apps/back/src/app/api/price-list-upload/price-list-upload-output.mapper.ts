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
			filepath: entity.filepath,
			errorMessage: entity.errorMessage,
			status: entity.status,
			jobId: entity.jobId,
			validRows: entity.validRows,
			chatgptAttempts: entity.chatgptAttempts,
			fromAddress: entity.fromAddress,
			dateCreate: entity.dateCreate,
			dateUpdate: entity.dateUpdate,
			userId: entity?.user?.id,
			priceListId: entity?.pricelist?.id ?? null,
		};
	}
}
