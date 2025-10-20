import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientStatDayEntity } from './client-stat-day.entity';
import { ClientStatFilterInterface } from './client-stat.interface';

export class ClientStatDayRepository extends EntityRepository<ClientStatDayEntity> {
	async sumSale(filter: ClientStatFilterInterface): Promise<Map<number, string>> {
		const clientIds = filter.clientIds || [];
		const period = filter.period;
		if (!clientIds.length || !period) {
			return new Map();
		}

		const knex = this.getEntityManager().getConnection().getKnex();

		const rows = await knex
			.withSchema('reports')
			.from('company_department_stat_day')
			.select({
				clientId: 'company_department_id',
				sum: knex.raw("COALESCE(SUM(sale_sum)::text, '0')"),
			})
			.whereIn('company_department_id', clientIds)
			.andWhere('period', '>=', period[0])
			.andWhere('period', '<=', period[1])
			.groupBy('company_department_id');

		const result = new Map<number, string>();
		for (const row of rows as Array<{ clientId: string | number; sum: string }>) {
			result.set(Number(row.clientId), row.sum || '0');
		}
		return result;
	}
}
