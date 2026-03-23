import { Injectable } from '@nestjs/common';
import { PriceListUploadProductEntity } from '@ets/service';
import { PriceListUploadProductOutput } from './price-list-upload-product.output';

@Injectable()
export class PriceListUploadProductOutputMapper {
	entityToOutput(entity: PriceListUploadProductEntity): PriceListUploadProductOutput {
		return {
			id: entity.id,
			qty: Number(entity.qty),
			price: Number(entity.price),
			priceWithMarkup: entity.priceWithMarkup != null ? Number(entity.priceWithMarkup) : null,
			name: entity.name,
			dateCreate: entity.dateCreate,
			productId: entity.product?.id ?? null,
		};
	}
}
