import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { UserEntity } from './user.entity';
import { UserFilterType } from './user.interface';

export class UserRepository extends EntityRepository<UserEntity> {
	private readonly logger = new Logger(UserRepository.name);

	async filter(filter: UserFilterType): Promise<UserEntity[]> {
		const q: FilterQuery<UserEntity> = {};

		// Фильтр по активности
		if (filter.active !== undefined) {
			q.active = filter.active;
		}

		// Фильтр по фейковости
		if (filter.isFake !== undefined) {
			q.isFake = filter.isFake;
		}

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		if (filter.roleIds && filter.roleIds.length > 0) {
			q.roles = { id: { $in: filter.roleIds }, module: { id: 5 } };
		}

		if (filter.departmentIds && filter.departmentIds.length > 0) {
			q.department = { id: { $in: filter.departmentIds } };
		}

		if (filter.sectionsIds && filter.sectionsIds.length > 0) {
			q.section = { id: { $in: filter.sectionsIds } };
		}

		// Фильтр по показу в контактах
		if (filter.showInContacts !== undefined) {
			q.showInContacts = filter.showInContacts;
		}

		// Руководитель = есть departmentsHead, не руководитель = нет
		if (filter.isHead !== undefined && filter.isHead !== null) {
			q.departmentsHead = filter.isHead ? { $ne: null } : null;
		}

		// Используем сформированный объект условий, а не весь filter,
		// иначе MikroORM попытается интерпретировать вложенные поля как where
		return this.find(q);
	}

	async findSubordinatesByHeadUserId(headUserId: number): Promise<UserEntity[]> {
		try {
			const sql = `
      WITH RECURSIVE department_hierarchy AS (
        SELECT
          id,
          parent_id,
          head_user_id,
          ARRAY[id] as path,
          false as is_cycle
        FROM mngr.department
        WHERE head_user_id = ?

        UNION ALL

        SELECT
          d.id,
          d.parent_id,
          d.head_user_id,
          dh.path || d.id,
          d.id = ANY(dh.path) as is_cycle
        FROM mngr.department d
        INNER JOIN department_hierarchy dh ON d.parent_id = dh.id
        WHERE NOT dh.is_cycle
      )
      SELECT DISTINCT u.*
      FROM mngr."user" u
      INNER JOIN department_hierarchy dh ON u.department_id = dh.id
      WHERE u.id != ?
        AND u.active = true
        AND NOT dh.is_cycle;
    `;

			const connection = this.em.getConnection();
			const result = await connection.execute(sql, [headUserId, headUserId]);

			const users = result.map((row: any) => this.em.map(UserEntity, row));

			this.logger.log(`Found ${users.length} subordinates for head user ${headUserId}`);
			return users;
		} catch (error) {
			this.logger.error(`Error finding subordinates for head user ${headUserId}:`, error);
			return [];
		}
	}
}
