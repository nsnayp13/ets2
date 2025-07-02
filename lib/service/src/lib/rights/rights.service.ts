import { Injectable } from '@nestjs/common';
import { UserEntity } from '../user/user.entity';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentEntity } from './component.entity';

/** В бд есть другие модули (Апп, и другие софты, сайт - 5) */
const MODULE_ID = 5;

@Injectable()
export class RightsService {
	constructor(private readonly em: EntityManager) {}

	async getComponentsByUser(user: UserEntity): Promise<ComponentEntity[]> {
		const roleComponents = await this.em
			.getRepository(ComponentEntity)
			.find({ module: { id: MODULE_ID }, roleComponents: { role: { roleUsers: { user } } } });

		const userComponents = await this.em.getRepository(ComponentEntity).find({
			module: { id: MODULE_ID },
			id: { $nin: roleComponents.map(i => i.id) },
			userComponents: { user },
		});

		return roleComponents.concat(userComponents);
	}
}
