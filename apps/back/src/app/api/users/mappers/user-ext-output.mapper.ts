import { Injectable } from '@nestjs/common';
import { UserExtEntity } from '@ets/service';
import { UserExtOutput } from '../model/user-ext.output';

@Injectable()
export class UserExtOutputMapper {
	entityToOutput(entity: UserExtEntity): UserExtOutput {
		return {
			id: entity.id,
			ext: entity.ext,
			providerId: entity.provider?.id ?? null,
			provider: entity.provider
				? {
						id: entity.provider.id,
						name: entity.provider.name,
					}
				: undefined,
		};
	}
}
