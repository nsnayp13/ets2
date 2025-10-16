import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { UserEntity } from './user.entity';
import { RoleEntity } from '../rights/role.entity';
import { UserRoleEntity } from '../rights/user-role.entity';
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
        AND NOT dh.is_cycle;
    `;

			const connection = this.em.getConnection();
			const result = await connection.execute(sql, [headUserId]);

			const users = result.map((row: any) => this.em.map(UserEntity, row));

			this.logger.log(`Found ${users.length} subordinates for head user ${headUserId}`);
			return users;
		} catch (error) {
			this.logger.error(`Error finding subordinates for head user ${headUserId}:`, error);
			return [];
		}
	}

	async findHeadByUserId(userId: number): Promise<UserEntity | null> {
		try {
			const sql = `
      SELECT uh.*
      FROM mngr."user" u
      INNER JOIN mngr.department d ON u.department_id = d.id
      INNER JOIN mngr."user" uh ON d.head_user_id = uh.id
      WHERE u.id = ?;
    `;

			const connection = this.em.getConnection();
			const rows = await connection.execute(sql, [userId]);

			if (rows.length === 0) {
				this.logger.debug(`No head found for user ${userId}`);
				return null;
			}

			return this.em.map(UserEntity, rows[0]);
		} catch (error) {
			this.logger.error(`Error finding head for user ${userId}:`, error);
			return null;
		}
	}

	async findUsersByRole(role: RoleEntity): Promise<UserEntity[]> {
		try {
			// Используем QueryBuilder для корректной фильтрации по связанным сущностям
			const qb = this.em.createQueryBuilder(UserEntity, 'u');

			qb.select('u.*')
				.join('membership.user_role', 'ur', { 'u.id': 'ur.user_id' })
				.where({ 'ur.role_id': role.id });

			const rows = await qb.execute();
			return rows.map((r: any) => this.em.map(UserEntity, r));
		} catch (error) {
			this.logger.error(`Error finding users by role ${role.id}:`, error);
			return [];
		}
	}

	async findUsersByRoleName(roleName: string): Promise<UserEntity[]> {
		try {
			// Используем EntityManager.find с правильным синтаксисом
			const userRoles = await this.em.find(
				UserRoleEntity,
				{ role: { name: roleName } },
				{ populate: ['user'] },
			);

			return userRoles.map(ur => ur.user).filter(Boolean);
		} catch (error) {
			this.logger.error(`Error finding users by role name ${roleName}:`, error);
			return [];
		}
	}
}
