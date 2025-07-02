import { EntityManager } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { UserResponse } from '@ets/types';
import { UserEntity } from './user.entity';

@Injectable()
export class UserMapper {
	constructor(private readonly em: EntityManager) {}

	entityToResponse(entity: UserEntity): UserResponse {
		return {
			id: entity.id,
			active: entity.active,
			lastName: entity.lastName,
			name: entity.name,
			headId: entity?.department?.userHead?.id,
			partnerId: entity?.partner?.id,
		};
	}
}
