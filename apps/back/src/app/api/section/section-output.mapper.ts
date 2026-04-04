import { Injectable } from '@nestjs/common';
import { SectionEntity } from '@ets/service';
import { SectionOutput } from './section-output';

@Injectable()
export class SectionOutputMapper {
	entityToOutput(entity: SectionEntity): SectionOutput {
		return {
			id: entity.id,
			title: entity.title ?? undefined,
			parentId: entity.parent ? entity.parent.id : null,
		};
	}
}
