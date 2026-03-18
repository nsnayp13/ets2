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
	 * Получить компоненты, к которым у пользователя есть доступ.
	 * Право = факт наличия связи (запись в component_role или component_user). read/write не учитываем.
	 */
	async getComponentsByUser(user: UserEntity): Promise<ComponentEntity[]> {
		const userWithRoles = await this.em
			.getRepository(UserEntity)
			.findOne(user.id, { populate: ['roles.module'] });

		const roleIds =
			userWithRoles?.roles
				.getItems()
				.filter(role => role.module?.id === MODULE_ID)
				.map(role => role.id) || [];

		// Компоненты через роли — любая запись в component_role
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

		// Компоненты напрямую пользователю — любая запись в component_user.
		// Условие по id добавляем только при наличии ролей, иначе не передаём id (чтобы не получить id IS NULL и пустой результат).
		const componentFilter: { module: { id: number }; id?: { $nin: number[] } } = {
			module: { id: MODULE_ID },
		};
		if (roleComponentIds.length > 0) {
			componentFilter.id = { $nin: roleComponentIds };
		}
		const userComponents = await this.em
			.getRepository(ComponentUserEntity)
			.find({ user: user.id, component: componentFilter }, { populate: ['component'] });

		const allComponentIds = new Set<number>();
		roleComponents.forEach(rc => allComponentIds.add(rc.component.id));
		userComponents.forEach(uc => allComponentIds.add(uc.component.id));

		// Загружаем компоненты по ID
		const components = await this.em.getRepository(ComponentEntity).find({
			id: { $in: Array.from(allComponentIds) },
		});

		return components;
	}

	/**
	 * Ключи (name) компонентов, к которым у пользователя есть доступ.
	 * Та же логика, что и getComponentsByUser — используется в гварде для ComponentRightsCtx.
	 */
	async getComponentKeysByUser(user: UserEntity): Promise<string[]> {
		const components = await this.getComponentsByUser(user);
		return components.map(c => c.name);
	}
}
