import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComponentRepository } from './component.repository';
import { ComponentUserEntity } from './component-user.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { ComponentEntity } from './component.entity';
import { UserEntity } from '../user/user.entity';
import {
	ComponentUserRightsSaveType,
	ComponentRoleRightsSaveType,
	ComponentUpdateType,
} from './component.types';
import { ModuleEntity } from './module.entity';
import { RoleEntity } from './role.entity';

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
	 * Создать новый компонент в модуле сайта (MODULE_ID)
	 */
	async createComponentForModule5(params: {
		name: string;
		title?: string | null;
		desc?: string | null;
	}): Promise<ComponentEntity> {
		const module = await this.em.getRepository(ModuleEntity).findOne(MODULE_ID);
		if (!module) {
			throw new Error(`Module with id ${MODULE_ID} not found`);
		}

		const component = new ComponentEntity();
		component.name = params.name;
		component.title = params.title ?? null;
		component.desc = params.desc ?? null;
		component.module = module;

		this.em.persist(component);
		await this.em.flush();

		return component;
	}

	/**
	 * Обновить компонент (модуль 5)
	 */
	async updateComponent(input: ComponentUpdateType): Promise<ComponentEntity> {
		const id = input.id;
		if (id == null || (typeof id === 'number' && Number.isNaN(id))) {
			throw new Error('Component id is required and must be a valid number');
		}
		const component = await this.em.findOne(
			ComponentEntity,
			{ id },
			{ populate: ['module'] },
		);
		if (!component) {
			throw new Error(`Component with id ${id} not found`);
		}
		if (component.module.id !== MODULE_ID) {
			throw new Error(`Component ${id} does not belong to module ${MODULE_ID}`);
		}
		if (input.name !== undefined) component.name = input.name;
		if (input.title !== undefined) component.title = input.title;
		if (input.desc !== undefined) component.desc = input.desc;
		this.em.persist(component);
		await this.em.flush();
		return component;
	}

	/**
	 * Получить права роли на компоненты (component_role, модуль 5)
	 */
	async getRoleComponentRights(roleId: number): Promise<ComponentRoleEntity[]> {
		const rights = await this.em.find(
			ComponentRoleEntity,
			{
				role: roleId,
				component: { module: { id: MODULE_ID } },
			},
			{ populate: ['component'] },
		);
		return rights;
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

		// Право = наличие записи. componentIds = у кого должна быть связь.
		const savedRights: ComponentUserEntity[] = [];
		const idSet = new Set(input.componentIds);

		for (const componentId of input.componentIds) {
			const component = await this.em.getRepository(ComponentEntity).findOne(componentId);
			if (!component) continue;
			const existingRight = existingRightsMap.get(componentId);
			if (existingRight) {
				savedRights.push(existingRight);
			} else {
				const componentUser = new ComponentUserEntity();
				componentUser.user = user;
				componentUser.component = component;
				this.em.persist(componentUser);
				savedRights.push(componentUser);
			}
		}

		for (const existingRight of existingRights) {
			if (!idSet.has(existingRight.component.id)) this.em.remove(existingRight);
		}

		await this.em.flush();
		return savedRights;
	}

	/**
	 * Сохранить права роли на компоненты (component_role).
	 * При read=false и write=false запись component_role удаляется.
	 */
	async saveRoleComponentRights(
		input: ComponentRoleRightsSaveType,
	): Promise<ComponentRoleEntity[]> {
		const role = await this.em.getRepository(RoleEntity).findOne(
			{ id: input.roleId },
			{ populate: ['module'] },
		);
		if (!role) {
			throw new Error(`Role with id ${input.roleId} not found`);
		}
		if (role.module.id !== MODULE_ID) {
			throw new Error(`Role ${input.roleId} does not belong to module ${MODULE_ID}`);
		}

		const existingRights = await this.getRoleComponentRights(input.roleId);
		const existingRightsMap = new Map<number, ComponentRoleEntity>();
		for (const right of existingRights) {
			existingRightsMap.set(right.component.id, right);
		}

		// Право = наличие записи. componentIds = у кого должна быть связь.
		const savedRights: ComponentRoleEntity[] = [];
		const idSet = new Set(input.componentIds);

		for (const componentId of input.componentIds) {
			const component = await this.em.getRepository(ComponentEntity).findOne({ id: componentId });
			if (!component) continue;
			const existingRight = existingRightsMap.get(componentId);
			if (existingRight) {
				savedRights.push(existingRight);
			} else {
				const componentRole = new ComponentRoleEntity();
				componentRole.role = role;
				componentRole.component = component;
				this.em.persist(componentRole);
				savedRights.push(componentRole);
			}
		}

		for (const existingRight of existingRights) {
			if (!idSet.has(existingRight.component.id)) this.em.remove(existingRight);
		}

		await this.em.flush();
		return savedRights;
	}
}
