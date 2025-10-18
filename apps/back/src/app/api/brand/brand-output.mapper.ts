import { Injectable } from '@nestjs/common';
import { BrandEntity } from '@ets/service';
import { BrandOutput } from './brand.output';

@Injectable()
export class BrandOutputMapper {
	entityToOutput(entity: BrandEntity): BrandOutput {
		const output = new BrandOutput();

		output.id = entity.id;
		output.dateCreate = entity.dateCreate;
		output.code = entity.code;
		output.name = entity.name;
		output.mainBrandId = entity.mainBrand.id;
		output.treated = entity.treated;
		output.markDeletion = entity.markDeletion;

		return output;
	}
}
