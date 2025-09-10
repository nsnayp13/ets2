import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { UserEntity } from './user.entity';
import { RoleEntity } from '../rights/role.entity';

@Injectable()
export class UserRepository extends EntityRepository<UserEntity> {
	constructor(em: EntityManager) {
		super(em, UserEntity);
	}

	async findSubordinatesByHeadUserId(headUserId: number): Promise<UserEntity[]> {
		const knex = this.em.getConnection().getKnex();

		const sql = knex
			.withRecursive('department_tree', qb => {
				qb.select('d.id')
					.from('mngr.department as d')
					.where('d.head_user_id', headUserId)
					.unionAll(function () {
						this.select('d2.id')
							.from('mngr.department as d2')
							.innerJoin('department_tree as dt', 'd2.parent_id', 'dt.id');
					});
			})
			.select('u.*')
			.from('mngr."user" as u')
			.innerJoin('department_tree as dt', 'u.department_id', 'dt.id');

		const rows = await this.em.getConnection().execute(sql.toQuery());
		return rows.map((r: any) => this.em.map(UserEntity, r));
	}

	async findHeadByUserId(userId: number): Promise<UserEntity | null> {
		const user = await this.findOne({ id: userId }, { populate: ['department.userHead'] });

		return user?.department?.userHead ?? null;
	}

	async findUsersByRole(role: RoleEntity): Promise<UserEntity[]> {
		const qb = this.em.createQueryBuilder(UserEntity, 'u');

		qb.select('u.*')
			.join('membership.user_role', 'ur', { 'u.id': 'ur.user_id' })
			.where({ 'ur.role_id': role.id });

		const rows = await qb.execute();
		return rows.map((r: any) => this.em.map(UserEntity, r));
	}
}
