import { Injectable } from '@nestjs/common';
import { TypeServiceEntity } from '@ets/service';
import { TypeServiceOutput } from '../model/type-service.output';

@Injectable()
export class TypeServiceOutputMapper {
	entityToOutput(entity: TypeServiceEntity): TypeServiceOutput {
		return {
			id: entity.id,
			name: entity.name,
			description: entity.description,
		};
	}
}
