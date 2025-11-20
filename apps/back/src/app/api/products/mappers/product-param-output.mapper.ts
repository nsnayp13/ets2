import { Injectable } from '@nestjs/common';
import { ProductParamEntity } from '@ets/service';
import { ProductParamOutput } from '../model/product-param.output';

@Injectable()
export class ProductParamOutputMapper {
	entityToOutput(entity: ProductParamEntity): ProductParamOutput {
		const output = new ProductParamOutput();

		output.id = entity.id;
		output.name = entity.name;
		output.value = entity.value;
		output.typeId = entity.typeId;
		output.productId = entity.product.id;

		return output;
	}
}
