import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';

/** Ключ месяца в `manager_plan_month.period` / `company_department_plan.period`: `YYYY-MM-01`. */
export type ManagerPlanMonthPeriodKey = string;

/** monthKey → userId → утверждённый план (как в {@link ManagerService.getPlans}). */
export type ManagerPlansByMonthByUserId = Map<ManagerPlanMonthPeriodKey, Map<number, number | null>>;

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
		const key = ManagerService.planPeriodKeyFirstOfMonth(monthContainingDate);
		const rows = await this.getPlans(key);
		return new Map(rows.map(r => [r.user_id, r.plan]));
	}

	/**
	 * Пакетная выборка месячных планов для набора пользователей и наборов периодов (первое число месяца).
	 * Одна поездка в БД: та же логика, что {@link getPlans} (`plan_from_company` vs `manager_plan_month` / план компании).
	 *
	 * @param monthFirstDays даты внутри нужных месяцев — нормализуются к ключу `YYYY-MM-01`
	 * @returns `Map<periodKey, Map<userId, plan>>`; для каждой пары (период × пользователь из `userIds`) есть значение (в т.ч. `null`)
	 */
	async getPlansByUserIdsForMonths(
		userIds: number[],
		monthFirstDays: Date[],
	): Promise<ManagerPlansByMonthByUserId> {
		const uniqueUserIds = [...new Set(userIds.filter(id => Number.isInteger(id) && id > 0))];
		const periodKeys = [
			...new Set(monthFirstDays.map(d => ManagerService.planPeriodKeyFirstOfMonth(d))),
		].sort();
		if (uniqueUserIds.length === 0 || periodKeys.length === 0) {
			return new Map();
		}
		for (const k of periodKeys) {
			if (!ManagerService.isValidPlanPeriodKey(k)) {
				throw new Error(`Некорректный ключ периода плана: ${k}`);
			}
		}

		const userPh = uniqueUserIds.map(() => '?').join(', ');
		const periodPh = periodKeys.map(() => '?').join(', ');
		const periodValueRows = periodKeys.map(() => '(?)').join(', ');
		const sql = `
WITH cdplan AS (
	SELECT u2.id AS user_id, cdp.period::text AS period, SUM(cdp.plan_approved)::int AS sum_plan
	FROM mngr.user u2
	INNER JOIN cstmr.company_department cd ON cd.responsible_id = u2.id
	INNER JOIN cstmr.company_department_plan cdp ON cdp.company_department_id = cd.id
	WHERE u2.id IN (${userPh})
		AND cdp.period::text IN (${periodPh})
	GROUP BY u2.id, cdp.period
)
SELECT u.id AS user_id, p.period,
	CASE WHEN ms.plan_from_company is false THEN mp.plan::int ELSE cdplan.sum_plan END AS plan
FROM mngr.user u
CROSS JOIN (VALUES ${periodValueRows}) AS p(period)
LEFT JOIN cdplan ON cdplan.user_id = u.id AND cdplan.period = p.period
LEFT JOIN manager_sales ms ON ms.user_id = u.id
LEFT JOIN mngr.manager_plan_month mp ON mp.user_id = u.id AND mp.period::text = p.period
WHERE u.id IN (${userPh})
`;
		// Порядок ? в SQL слева направо: cdplan user IN, cdplan period IN, VALUES, outer user IN
		const params = [...uniqueUserIds, ...periodKeys, ...periodKeys, ...uniqueUserIds];
		const rows = (await this.em.getConnection().execute(sql, params)) as Array<{
			user_id: number;
			period: string;
			plan: number | null;
		}>;

		const byMonth: ManagerPlansByMonthByUserId = new Map();
		for (const pk of periodKeys) {
			byMonth.set(pk, new Map());
		}
		for (const row of rows) {
			const periodKey = String(row.period);
			const inner = byMonth.get(periodKey);
			if (inner != null) {
				inner.set(row.user_id, row.plan != null ? Number(row.plan) : null);
			}
		}
		return byMonth;
	}

	/**
	 * Ключи периодов `YYYY-MM-01` с января по декабрь календарного года (для батча планов за год).
	 */
	static calendarYearMonthPeriodKeys(year: number): ManagerPlanMonthPeriodKey[] {
		if (!Number.isInteger(year)) {
			throw new Error(`year: ожидается целое число`);
		}
		return Array.from({ length: 12 }, (_, i) => {
			const m = String(i + 1).padStart(2, '0');
			return `${year}-${m}-01`;
		});
	}

	/** Ключ периода плана в БД — всегда первое число календарного месяца (`YYYY-MM-01`). */
	static planPeriodKeyFirstOfMonth(d: Date): ManagerPlanMonthPeriodKey {
		const y = d.getFullYear();
		const mo = d.getMonth();
		const m = String(mo + 1).padStart(2, '0');
		return `${y}-${m}-01`;
	}

	private static isValidPlanPeriodKey(k: string): boolean {
		return /^\d{4}-\d{2}-01$/.test(k);
	}

}
