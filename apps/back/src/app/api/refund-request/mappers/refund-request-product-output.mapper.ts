import { Injectable } from '@nestjs/common';
import { RefundRequestProductsEntity } from '@ets/service';
import { RefundRequestProductOutput } from '../model/refund-request-product.output';

@Injectable()
export class RefundRequestProductOutputMapper {
	entityToOutput(entity: RefundRequestProductsEntity): RefundRequestProductOutput {
		const output = new RefundRequestProductOutput();

		output.id = entity.id;
		output.refundRequestId = entity.refundRequest.id;
		output.productId = entity.product?.id ?? null;
		output.qty = entity.qty;
		output.nameFromDocument = entity.nameFromDocument;
		output.priceFromDocument = entity.priceFromDocument;
		output.gtd = entity.gtd ?? null;

		return output;
	}
}
