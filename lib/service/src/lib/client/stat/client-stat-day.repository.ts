import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientStatDayEntity } from './client-stat-day.entity';
import { ClientStatFilterInterface } from './client-stat.interface';

export class ClientStatDayRepository extends EntityRepository<ClientStatDayEntity> {
	async aggregateAll(filter: ClientStatFilterInterface): Promise<Map<number, any>> {
		const clientIds = filter.clientIds || [];
		const period = filter.period;
		const result = new Map<number, any>();
		if (!clientIds.length || !period) return result;

		const knex = this.getEntityManager().getConnection().getKnex();

		const rows = await knex
			.withSchema('reports')
			.from('company_department_stat_day')
			.select({ clientId: 'company_department_id' })
			.select(
				knex.raw('COALESCE(SUM(hit_sum)::text, \'0\') as "hitSum"'),
				knex.raw('COALESCE(SUM(hit_count), 0) as "hitCount"'),
				knex.raw('COALESCE(SUM(order_sum)::text, \'0\') as "orderSum"'),
				knex.raw('COALESCE(SUM(order_count), 0) as "orderCount"'),
				knex.raw('COALESCE(SUM(sale_sum)::text, \'0\') as "saleSum"'),
				knex.raw('COALESCE(SUM(sale_cost_sum)::text, \'0\') as "saleCostSum"'),
				knex.raw('COALESCE(SUM(accounts_receivable)::text, \'0\') as "accountsReceivable"'),
				knex.raw(
					'COALESCE(SUM(outstanding_receivables)::text, \'0\') as "outstandingReceivables"',
				),
				knex.raw(
					'COALESCE(SUM(forthcoming_receivables)::text, \'0\') as "forthcomingReceivables"',
				),
				knex.raw('COALESCE(SUM(days_accounts_receivable), 0) as "daysAccountsReceivable"'),
				knex.raw('COALESCE(SUM(days_past_due), 0) as "daysPastDue"'),
				knex.raw('COALESCE(SUM(call_count), 0) as "callCount"'),
				knex.raw('COALESCE(SUM(call_duration), 0) as "callDuration"'),
				knex.raw('COALESCE(SUM(cash_inflow)::text, \'0\') as "cashInflow"'),
				knex.raw('COALESCE(SUM(task_cnt_manual), 0) as "taskCntManual"'),
				knex.raw('COALESCE(SUM(task_cnt_done_manual), 0) as "taskCntDoneManual"'),
				knex.raw('COALESCE(SUM(task_cnt_expired_manual), 0) as "taskCntExpiredManual"'),
				knex.raw('COALESCE(SUM(task_cnt_auto), 0) as "taskCntAuto"'),
				knex.raw('COALESCE(SUM(task_cnt_done_auto), 0) as "taskCntDoneAuto"'),
				knex.raw('COALESCE(SUM(task_cnt_expired_auto), 0) as "taskCntExpiredAuto"'),
				knex.raw('COALESCE(SUM(hits_count), 0) as "hitsCount"'),
				knex.raw('COALESCE(SUM(hits_price)::text, \'0\') as "hitsPrice"'),
				knex.raw('COALESCE(SUM(hits_uniq_count), 0) as "hitsUniqCount"'),
				knex.raw('COALESCE(SUM(hits_uniq_price)::text, \'0\') as "hitsUniqPrice"'),
				knex.raw('COALESCE(SUM(hits_nal_count), 0) as "hitsNalCount"'),
				knex.raw('COALESCE(SUM(hits_nal_price)::text, \'0\') as "hitsNalPrice"'),
				knex.raw('COALESCE(SUM(hits_uniq_nal_count), 0) as "hitsUniqNalCount"'),
				knex.raw('COALESCE(SUM(hits_uniq_nal_price)::text, \'0\') as "hitsUniqNalPrice"'),
				knex.raw('COALESCE(SUM(orders_count), 0) as "ordersCount"'),
				knex.raw('COALESCE(SUM(orders_sum)::text, \'0\') as "ordersSum"'),
				knex.raw('COALESCE(SUM(hits_ordered_count), 0) as "hitsOrderedCount"'),
				knex.raw('COALESCE(SUM(hits_ordered_sum)::text, \'0\') as "hitsOrderedSum"'),
				knex.raw('COALESCE(SUM(order_uniq_nal_price)::text, \'0\') as "orderUniqNalPrice"'),
				knex.raw('COALESCE(SUM(hits_mobile), 0) as "hitsMobile"'),
				knex.raw('COALESCE(SUM(order_sum_fast)::text, \'0\') as "orderSumFast"'),
				knex.raw(
					'COALESCE(SUM(hits_uniq_nal_price_fast)::text, \'0\') as "hitsUniqNalPriceFast"',
				),
			)
			.whereIn('company_department_id', clientIds)
			.andWhere('period', '>=', period[0])
			.andWhere('period', '<=', period[1])
			.groupBy('company_department_id');

		for (const row of rows as any[]) {
			result.set(Number(row.clientId), row);
		}
		return result;
	}
}
