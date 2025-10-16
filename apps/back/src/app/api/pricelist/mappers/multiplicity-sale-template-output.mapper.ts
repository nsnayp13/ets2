import { Injectable } from '@nestjs/common';
import { MultiplicitySaleTemplateEntity } from '@ets/service';
import { MultiplicitySaleTemplateOutput } from '../model/multiplicity-sale-template.output';

@Injectable()
export class MultiplicitySaleTemplateOutputMapper {
	entityToOutput(entity: MultiplicitySaleTemplateEntity): MultiplicitySaleTemplateOutput {
		return {
			id: entity.id,
			name: entity.name,
			description: entity.description,
		};
	}
}
