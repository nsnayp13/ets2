import { Injectable } from '@nestjs/common';
import { UserEntity } from '../user/user.entity';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentEntity } from './component.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { ComponentUserEntity } from './component-user.entity';

/** В бд есть другие модули (Апп, и другие софты, сайт - 5) */
const MODULE_ID = 5;

@Injectable()
export class RightsService {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Получить компоненты, к которым у пользователя есть доступ
	 *
	 * Логика:
	 * 1. Получаем компоненты через роли пользователя (component_role)
	 * 2. Получаем компоненты напрямую назначенные пользователю (component_user)
	 * 3. Объединяем результаты, исключая дубликаты
	 */
	async getComponentsByUser(user: UserEntity): Promise<ComponentEntity[]> {
		// Получаем роли пользователя для модуля
		const userWithRoles = await this.em
			.getRepository(UserEntity)
			.findOne(user.id, { populate: ['roles.module'] });

		const roleIds =
			userWithRoles?.roles
				.getItems()
				.filter(role => role.module?.id === MODULE_ID)
				.map(role => role.id) || [];

		// 1. Получаем компоненты через роли (component_role) с populate компонента
		const roleComponents =
			roleIds.length > 0
				? await this.em.getRepository(ComponentRoleEntity).find(
						{
							role: { id: { $in: roleIds } },
							component: { module: { id: MODULE_ID } },
						},
						{ populate: ['component'] },
					)
				: [];

		const roleComponentIds = roleComponents.map(rc => rc.component.id);

		// 2. Получаем компоненты напрямую назначенные пользователю (component_user)
		// Исключаем те, которые уже получены через роли
		const userComponents = await this.em.getRepository(ComponentUserEntity).find(
			{
				user: user.id,
				component: {
					module: { id: MODULE_ID },
					id: roleComponentIds.length > 0 ? { $nin: roleComponentIds } : undefined,
				},
			},
			{ populate: ['component'] },
		);

		// 3. Объединяем компоненты из ролей и пользователя
		const allComponentIds = new Set<number>();
		roleComponents.forEach(rc => allComponentIds.add(rc.component.id));
		userComponents.forEach(uc => allComponentIds.add(uc.component.id));

		// Загружаем компоненты по ID
		const components = await this.em.getRepository(ComponentEntity).find({
			id: { $in: Array.from(allComponentIds) },
		});

		return components;
	}
}
