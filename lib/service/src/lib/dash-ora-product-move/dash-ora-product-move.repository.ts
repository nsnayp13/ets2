import { EntityRepository } from '@mikro-orm/postgresql';
import { DashOraProductMoveEntity } from './dash-ora-product-move.entity';

/** Максимум строк для админского канбана ORA (защита от неограниченной выборки). */
export const ADMIN_DASH_ORA_PRODUCT_MOVE_MAX = 5000;

export class DashOraProductMoveRepository extends EntityRepository<DashOraProductMoveEntity> {
	async findAllForAdminKanban(): Promise<DashOraProductMoveEntity[]> {
		return this.find(
			{ mark_del: false },
			{
				populate: ['status'],
				orderBy: { dm: 'DESC', documentId: 'DESC' },
				limit: ADMIN_DASH_ORA_PRODUCT_MOVE_MAX,
			},
		);
	}
}
