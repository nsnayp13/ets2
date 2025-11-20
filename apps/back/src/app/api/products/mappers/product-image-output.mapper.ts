import { Injectable } from '@nestjs/common';
import { ProductImageEntity } from '@ets/service';
import { ProductImageOutput } from '../model/product-image.output';

@Injectable()
export class ProductImageOutputMapper {
	entityToOutput(entity: ProductImageEntity): ProductImageOutput {
		const output = new ProductImageOutput();

		output.id = entity.id;
		output.path = entity.path;
		output.productId = entity.product.id;

		return output;
	}
}
