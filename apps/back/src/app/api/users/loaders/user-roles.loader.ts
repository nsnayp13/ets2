import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { RoleEntity } from '@ets/service';

/**
 * UserRolesDataLoader - DataLoader для загрузки ролей пользователей
 *
 * @description DataLoader для эффективной загрузки ролей пользователей.
 * Решает проблему N+1 запросов при загрузке ролей для множества пользователей.
 */
@Injectable({ scope: Scope.REQUEST })
export class UserRolesDataLoader {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Создает DataLoader для загрузки ролей пользователей
	 *
	 * @returns DataLoader<number, RoleEntity[]>
	 */
	userRoles(): DataLoader<number, RoleEntity[]> {
		return new DataLoader<number, RoleEntity[]>(async (userIds: readonly number[]) => {
			// Загружаем роли для пользователей с фильтром по module_id = 5
			const roles = await this.em.find(
				RoleEntity,
				{
					users: { id: { $in: [...userIds] } },
					module: { id: 5 },
				},
				{ populate: ['users', 'module'] },
			);

			// Группируем роли по пользователям
			const rolesByUser = new Map<number, RoleEntity[]>();

			// Инициализируем пустые массивы для всех пользователей
			userIds.forEach(userId => {
				rolesByUser.set(userId, []);
			});

			// Заполняем роли для каждого пользователя
			roles.forEach(role => {
				role.users.getItems().forEach(user => {
					const existingRoles = rolesByUser.get(user.id) || [];
					existingRoles.push(role);
					rolesByUser.set(user.id, existingRoles);
				});
			});

			// Возвращаем роли в том же порядке, что и входные userIds
			return userIds.map(userId => rolesByUser.get(userId) || []);
		});
	}
}
