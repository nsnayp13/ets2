import { EntityManager } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { UserResponseInterface } from './user.interface';
import { UserEntity } from './user.entity';

@Injectable()
export class UserMapper {
	constructor(private readonly em: EntityManager) {}

	entityToResponse(entity: UserEntity): UserResponseInterface {
		return {
			id: entity.id,
			active: entity.active,
			lastName: entity.lastName,
			name: entity.name,
			secondName: entity.secondName,
			headId: entity?.department?.userHead?.id,
			departmentId: entity?.department?.id,
			customerId: entity?.customerId,
			partnerId: entity?.partner?.id,
			email: entity.email,
			phoneWork: entity.phoneWork,
			showInListManager: entity.showInListManager,
			showInMonitor: entity.showInMonitor,
		};
	}
}
