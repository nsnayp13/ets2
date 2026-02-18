import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentRepository } from './component.repository';
import { ComponentUserEntity } from './component-user.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { ComponentEntity } from './component.entity';
import { UserEntity } from '../user/user.entity';
import { ComponentUserRightsSaveType } from './component.types';

/** В бд есть другие модули (Апп, и другие софты, сайт - 5) */
const MODULE_ID = 5;

@Injectable()
export class ComponentService {
	constructor(
		private readonly componentRepo: ComponentRepository,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получить все компоненты модуля
	 */
	async getComponents(moduleId: number = MODULE_ID): Promise<ComponentEntity[]> {
		const components = await this.componentRepo.filter({ moduleId });
		// Сортируем по названию для удобства
		return components.sort((a, b) => {
			const nameA = (a.title || a.name || '').toLowerCase();
			const nameB = (b.title || b.name || '').toLowerCase();
			return nameA.localeCompare(nameB, 'ru');
		});
	}

	/**
	 * Получить права пользователя на компоненты
	 *
	 * Возвращает прямые права пользователя из component_user.
	 * Права через роли (component_role) не включаются, так как они управляются отдельно.
	 */
	async getUserComponentRights(userId: number): Promise<ComponentUserEntity[]> {
		const rights = await this.em.find(
			ComponentUserEntity,
			{
				user: userId,
				component: { module: { id: MODULE_ID } },
			},
			{ populate: ['component'] },
		);
		return rights;
	}

	/**
	 * Получить все права пользователя на компоненты (включая через роли)
	 *
	 * Возвращает объединенные права:
	 * 1. Прямые права пользователя (component_user)
	 * 2. Права через роли пользователя (component_role)
	 *
	 * Приоритет: прямые права пользователя имеют приоритет над правами через роли
	 */
	async getAllUserComponentRights(userId: number): Promise<
		{
			componentId: number;
			read: boolean;
			write: boolean;
			source: 'user' | 'role';
		}[]
	> {
		// Получаем роли пользователя для модуля
		const user = await this.em.findOne(UserEntity, userId, {
			populate: ['roles.module'],
		});
		if (!user) {
			return [];
		}

		const roleIds =
			user.roles
				.getItems()
				.filter(role => role.module?.id === MODULE_ID)
				.map(role => role.id) || [];

		// 1. Получаем прямые права пользователя
		const userRights = await this.getUserComponentRights(userId);
		const userRightsMap = new Map<number, { read: boolean; write: boolean }>();
		userRights.forEach(right => {
			userRightsMap.set(right.component.id, {
				read: right.read,
				write: right.write,
			});
		});

		// 2. Получаем права через роли
		const roleRights =
			roleIds.length > 0
				? await this.em.find(
						ComponentRoleEntity,
						{
							role: { id: { $in: roleIds } },
							component: { module: { id: MODULE_ID } },
						},
						{ populate: ['component', 'role'] },
					)
				: [];

		// 3. Объединяем права (прямые права имеют приоритет)
		const allRightsMap = new Map<
			number,
			{ read: boolean; write: boolean; source: 'user' | 'role' }
		>();

		// Сначала добавляем права через роли
		roleRights.forEach(roleRight => {
			const componentId = roleRight.component.id;
			// Добавляем только если нет прямого права пользователя
			if (!userRightsMap.has(componentId)) {
				allRightsMap.set(componentId, {
					read: roleRight.read,
					write: roleRight.write,
					source: 'role',
				});
			}
		});

		// Затем добавляем прямые права пользователя (они имеют приоритет)
		userRights.forEach(userRight => {
			allRightsMap.set(userRight.component.id, {
				read: userRight.read,
				write: userRight.write,
				source: 'user',
			});
		});

		// Преобразуем в массив
		const result = Array.from(allRightsMap.entries()).map(([componentId, rights]) => ({
			componentId,
			...rights,
		}));
		console.log('getAllUserComponentRights для userId:', userId, {
			userRightsCount: userRights.length,
			roleRightsCount: roleRights.length,
			resultCount: result.length,
			result: result,
		});
		return result;
	}

	/**
	 * Сохранить права пользователя на компоненты
	 */
	async saveUserComponentRights(
		input: ComponentUserRightsSaveType,
	): Promise<ComponentUserEntity[]> {
		const user = await this.em.getRepository(UserEntity).findOne(input.userId);
		if (!user) {
			throw new Error(`User with id ${input.userId} not found`);
		}

		// Получаем существующие права пользователя
		const existingRights = await this.getUserComponentRights(input.userId);
		const existingRightsMap = new Map<number, ComponentUserEntity>();
		for (const right of existingRights) {
			existingRightsMap.set(right.component.id, right);
		}

		// Создаем или обновляем права
		const savedRights: ComponentUserEntity[] = [];
		for (const right of input.componentRights) {
			const component = await this.em
				.getRepository(ComponentEntity)
				.findOne(right.componentId);
			if (!component) {
				continue;
			}

			// Проверяем, существует ли уже право для этого компонента
			const existingRight = existingRightsMap.get(right.componentId);
			if (existingRight) {
				// Обновляем существующее право
				existingRight.read = right.read;
				existingRight.write = right.write;
				this.em.persist(existingRight);
				savedRights.push(existingRight);
			} else {
				// Создаем новое право
				const componentUser = new ComponentUserEntity();
				componentUser.user = user;
				componentUser.component = component;
				componentUser.read = right.read;
				componentUser.write = right.write;
				this.em.persist(componentUser);
				savedRights.push(componentUser);
			}
		}

		// Удаляем права, которые больше не нужны (если они были удалены из списка)
		for (const existingRight of existingRights) {
			const stillExists = input.componentRights.some(
				r => r.componentId === existingRight.component.id,
			);
			if (!stillExists) {
				this.em.remove(existingRight);
			}
		}

		await this.em.flush();
		return savedRights;
	}
}
