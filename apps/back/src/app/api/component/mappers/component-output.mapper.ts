import { Injectable } from '@nestjs/common';
import { ComponentEntity } from '@ets/service';
import { ComponentOutput } from '../model/component.output';

@Injectable()
export class ComponentOutputMapper {
	/**
	 * Преобразует Entity в Output модель
	 */
	entityToOutput(entity: ComponentEntity): ComponentOutput {
		return {
			id: entity.id,
			name: entity.name,
			title: entity.title || undefined,
			desc: entity.desc || undefined,
			moduleId: entity.module.id,
		};
	}
}
