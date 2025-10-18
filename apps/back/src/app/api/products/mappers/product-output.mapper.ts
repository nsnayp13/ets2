import { Injectable } from '@nestjs/common';
import { ProductEntity } from '@ets/service';
import { ProductOutput } from '../model/product.output';

@Injectable()
export class ProductOutputMapper {
	entityToOutput(entity: ProductEntity): ProductOutput {
		const output = new ProductOutput();

		output.id = entity.id;
		output.dateCreate = entity.dateCreate;
		output.oem = entity.oem;
		output.name = entity.name;
		output.groupId = entity.groupId;
		output.weight = entity.weight;
		output.crossGroupIdOld = entity.crossGroupIdOld;

		// FK поля для DataLoaders
		output.brandId = entity.brand.id;
		output.typeId = entity.productType?.id;
		output.crossGroupId = entity.crossGroup?.id;

		return output;
	}
}
