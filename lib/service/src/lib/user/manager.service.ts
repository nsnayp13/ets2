import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class ManagerService {
	constructor(private em: EntityManager) {}

	async getPlans(firstDayMonth: string): Promise<{ user_id: number; plan: number | null }[]> {
		return this.em.execute(`with cdplan as (
 select u.id as user_id, sum(cdp.plan_approved) from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
left join cstmr.company_department_plan cdp on cdp.company_department_id = cd.id
where cdp.period = '${firstDayMonth}'
            group by u.id
)
select u.id as user_id, case when ms.plan_from_company is false then  mp.plan::int else cdplan.sum::int end as plan from mngr.user u
left join cdplan on cdplan.user_id = u.id
left join manager_sales ms on ms.user_id = u.id
left join mngr.manager_plan_month mp on mp.user_id = u.id and mp.period= '${firstDayMonth}'`);
	}

	/**
	 * Планы продаж по пользователям на месяц, в котором лежит дата (берётся первое число месяца).
	 * @returns Map userId → plan (null если плана нет)
	 */
	async getPlansByUserIdForMonth(monthContainingDate: Date): Promise<Map<number, number | null>> {
		const key = ManagerService.planMonthKey(monthContainingDate);
		const rows = await this.getPlans(key);
		return new Map(rows.map(r => [r.user_id, r.plan]));
	}

	/** Ключ периода плана в БД — всегда первое число календарного месяца. */
	private static planMonthKey(d: Date): string {
		const y = d.getFullYear();
		const mo = d.getMonth();
		const m = String(mo + 1).padStart(2, '0');
		return `${y}-${m}-01`;
	}

}
