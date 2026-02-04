import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { DepartmentEntity, UserAccessDepartmentEntity } from '@ets/service';

/**
 * UserDepartmentsDataLoader - DataLoader для загрузки подразделений доступа пользователей
 *
 * @description DataLoader для эффективной загрузки подразделений доступа пользователей.
 * Решает проблему N+1 запросов при загрузке подразделений для множества пользователей.
 */
@Injectable({ scope: Scope.REQUEST })
export class UserDepartmentsDataLoader {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Создает DataLoader для загрузки подразделений доступа пользователей
	 *
	 * @returns DataLoader<number, DepartmentEntity[]>
	 */
	userDepartments(): DataLoader<number, DepartmentEntity[]> {
		return new DataLoader<number, DepartmentEntity[]>(async (userIds: readonly number[]) => {
			// Загружаем связи user_access_department для всех пользователей
			const userDepartments = await this.em.find(
				UserAccessDepartmentEntity,
				{
					user: { id: { $in: [...userIds] } },
				},
				{ populate: ['user', 'department'] },
			);

			// Группируем подразделения по пользователям
			const departmentsByUser = new Map<number, DepartmentEntity[]>();

			// Инициализируем пустые массивы для всех пользователей
			userIds.forEach(userId => {
				departmentsByUser.set(userId, []);
			});

			// Заполняем подразделения для каждого пользователя
			userDepartments.forEach(userDepartment => {
				const existingDepartments = departmentsByUser.get(userDepartment.user.id) || [];
				existingDepartments.push(userDepartment.department);
				departmentsByUser.set(userDepartment.user.id, existingDepartments);
			});

			// Возвращаем подразделения в том же порядке, что и входные userIds
			return userIds.map(userId => departmentsByUser.get(userId) || []);
		});
	}
}
