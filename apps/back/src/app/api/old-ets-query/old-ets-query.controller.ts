import { BadRequestException, Body, Controller, Get, Logger, Param, Post } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { SectionEntity, UserAccessDivisionEntity } from '@ets/service';

/**
 * Контроллер для переноса запросов из siteapi на текущий бек.
 * SQL запросы скопированы из siteapi ClientController (StatMonitorUser, StatMonitorAll).
 * Путь: OLD_ETS_CONTROLLER_QUERY = 'old-ets'
 */
const OLD_ETS_CONTROLLER_QUERY = 'old-ets';

/** Формат ответа siteapi (response.data + error) */
export interface SiteApiResponseDto<T> {
	response: {
		data?: T;
		error: boolean;
		errorDescription?: string;
	};
}

/** Элемент stat-monitor/all (как в siteapi) */
export interface StatMonitorAllRowDto {
	userId: number;
	potential: number;
	plan: number;
	fact: number;
	factToday: number;
	clientsWithPotential: number;
	clientsWithPlan: number;
	clientsWithOrder: number;
	pdzStart: number;
	pdzNow: number;
	percent: number;
	invoice_received: number;
	invoice_received_false: number;
}

/** Элемент stat-monitor/user (как в siteapi) */
export interface StatMonitorUserRowDto {
	company_department_id: number;
	company_name: string;
	potential: number;
	hits: number;
	plan: number;
	fact: number;
	withPlan?: string;
	status?: string;
	calls_qty: number;
	calls_duration: number;
}

export class StatMonitorAllBodyDto {
	date?: string;
}

function toRows<T>(raw: unknown): T[] {
	if (Array.isArray(raw)) return raw as T[];
	const r = (raw as { rows?: T[] })?.rows;
	return r ?? [];
}

/** YYYY-MM-DD по локальной дате (не UTC), чтобы period совпадал с БД (первый день месяца). */
function ymd(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

@Controller(OLD_ETS_CONTROLLER_QUERY)
export class OldEtsQueryController {
	private readonly logger = new Logger(OldEtsQueryController.name);

	constructor(private readonly em: EntityManager) {}

	/**
	 * POST kpi/stat-monitor/all — сводка по всем пользователям (KPI). SQL из siteapi ClientController::StatMonitorAll.
	 */
	@Post('kpi/stat-monitor/all')
	async statMonitorAll(
		@Body() body: StatMonitorAllBodyDto,
	): Promise<SiteApiResponseDto<StatMonitorAllRowDto[]>> {
		let firstDay = new Date();
		if (body?.date) {
			firstDay = new Date(body.date);
		}
		firstDay.setDate(1);
		firstDay.setHours(0, 0, 0, 0);

		const todayReal = new Date();

		const firstDayStr = ymd(firstDay);
		const todayRealStr = ymd(todayReal);

		const sql = `
        with clientsWithPlan as (
            select cd.id, u.id as user_id, sum(sumsale.t) plan from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join
                (
                     select company_department_id, 1 as t
                     from cstmr.company_department_plan 
                     where period = '${firstDayStr}' and plan_approved is not null
                     group by company_department_id 
                )
            sumsale on sumsale.company_department_id = cd.id
            group by cd.id, u.id having sum(sumsale.t)>0
            ),
            clientsWithPotential as (
                select cd.id, u.id as user_id, sum(potential) potential from mngr.user u
                left join cstmr.company_department cd on cd.responsible_id = u.id
                where cd.potential>0
                group by cd.id, u.id
            ),
            clientsWithPotentialAndPlan as (
                select clientsWithPotential.id, clientsWithPotential.user_id, clientsWithPlan.plan, clientsWithPotential.potential from clientsWithPlan left join clientsWithPotential on clientsWithPotential.id = clientsWithPlan.id 
                where clientsWithPlan.plan > 0 and clientsWithPotential.potential > 0
            ),
            clientsWithPotentialWithoutPlan as (
                select clientsWithPotential.id, clientsWithPotential.user_id, clientsWithPotential.potential from clientsWithPotential left join clientsWithPlan on clientsWithPotential.id = clientsWithPlan.id 
                where clientsWithPlan.id is null
            ),
            clientsSales as (
                select cd.id, sum(sale_sum), sum(sale_sum) - sum(sale_cost_sum) as sale_sum_diff, sum(sale_cost_sum) as sale_cost_sum from cstmr.company_department cd 
                left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
                where cdst.period>= '${firstDayStr}'
                group by cd.id
            ), 
            calls as (
                select cd.id, cd.responsible_id , sum(c.duration)  duration,count(c.id) as qty
                from cstmr.calls c 
                left join cstmr.contact_person_phone cpp on cpp.phone_number = c.phone_number
                left join cstmr.company_department_contact_person cdcp on cdcp.contact_person_id = cpp.contact_person_id
                left join cstmr.company_department cd on cd.id = cdcp.company_department_id
                where c.dc >= '${firstDayStr}' and c.duration > 5
                group by cd.id, cd.responsible_id
            ),
            clientsWithPotentialAndPlanCount as (
                select user_id , count(id) from clientsWithPotentialAndPlan group by user_id
            ),
            clientsWithPotentialWithoutPlanCount as (
                select user_id , count(id) from clientsWithPotentialWithoutPlan group by user_id
            ),
            clientsWithPotentialAndPlanCalls as (
                select clientsWithPotentialAndPlan.user_id, count(clientsWithPotentialAndPlan.id) qty, sum(calls.duration) duration from clientsWithPotentialAndPlan 
                left join calls on calls.id = clientsWithPotentialAndPlan.id where calls.qty>0 group by clientsWithPotentialAndPlan.user_id
            ),
            clientsWithPotentialWithoutPlanCalls as (
                select clientsWithPotentialWithoutPlan.user_id, count(clientsWithPotentialWithoutPlan.id) qty, sum(calls.duration) duration from clientsWithPotentialWithoutPlan 
                left join calls on calls.id = clientsWithPotentialWithoutPlan.id where calls.qty>0 group by clientsWithPotentialWithoutPlan.user_id
            ),
            clientsWithPotentialAndPlanSales as (
                select clientsWithPotentialAndPlan.user_id, sum(sum) sum, count(clientsWithPotentialAndPlan.id) from clientsWithPotentialAndPlan 
	            left join clientsSales on clientsSales.id = clientsWithPotentialAndPlan.id where sum>0 group by clientsWithPotentialAndPlan.user_id
            ),
            clientsWithPotentialWithoutPlanSales as (
                select clientsWithPotentialWithoutPlan.user_id, sum(sum) sum, count(clientsWithPotentialWithoutPlan.id) from clientsWithPotentialWithoutPlan 
	            left join clientsSales on clientsSales.id = clientsWithPotentialWithoutPlan.id where sum>0 group by clientsWithPotentialWithoutPlan.user_id
            ),
            clientsWithPlanCount as (
                select clientsWithPlan.user_id, count(clientsWithPlan.id) as count from clientsWithPlan 
                where plan>0
	            group by user_id 
            )

        select 
        u.id as user_id,
        sale_sum.sum as fact, 
        sale_sum.sale_sum_diff as sale_sum_diff, 
        sale_sum_today.sum as factToday, 
        sale_sum.sale_cost_sum as sale_cost_sum,
        clientsWithOrder.sum as clientsWithOrder,
        clientsTotal.count as clientstotal,
        pdz_start.pdz_start,
        pdz_now.pdz_now,
        invoice_received.invoice_received,
        invoice_received.invoice_received_false,
        potentail.sum as potentail,
        clientsWithPotential.count as clientsWithPotential,
        case when ms.plan_from_company is false then  mp.plan else cdplan.sum end as plan,
        c1.count as potential_plan_count,
        c2.count as potential_without_plan_count,
        c3.qty as potential_plan_calls_count,
        c4.qty as potential_without_plan_calls_count,
        c5.sum as potential_plan_sale_sum,
        c5.count as potential_plan_sale_count,
        c6.sum as potential_without_plan_sale_sum,
        c6.count as potential_without_plan_sale_count,
        c7.count as plan_count
        from mngr.user u
        
        left join clientsWithPotentialAndPlanCount c1 on c1.user_id = u.id
        left join clientsWithPotentialWithoutPlanCount c2 on c2.user_id = u.id
        left join clientsWithPotentialAndPlanCalls c3 on c3.user_id = u.id
        left join clientsWithPotentialWithoutPlanCalls c4 on c4.user_id = u.id
        left join clientsWithPotentialAndPlanSales c5 on c5.user_id = u.id
        left join clientsWithPotentialWithoutPlanSales c6 on c6.user_id = u.id
        left join clientsWithPlanCount c7 on c7.user_id = u.id

        left join mngr.manager_plan_month mp on mp.user_id = u.id and mp.period= '${firstDayStr}'
        left join manager_sales ms on ms.user_id = u.id 
        
        left join (
            select u.id as user_id, sum(cdp.plan_approved) as sum from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id 
			left join cstmr.company_department_plan cdp on cdp.company_department_id = cd.id
			where cdp.period = '${firstDayStr}'
            group by u.id
        ) cdplan on cdplan.user_id = u.id

        left join (
            select u.id as user_id, count(cd.id) as count from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id 
            group by u.id
        ) clientsTotal on clientsTotal.user_id = u.id

        left join (
            select u.id as user_id, count(cd.id) as count from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id and cd.potential>0
            where cd.potential>0
            group by u.id
        ) clientsWithPotential on clientsWithPotential.user_id = u.id
        
        left join (
            select u.id as user_id, sum(potential) as sum from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            where cd.potential>0
            group by u.id
        ) potentail on potentail.user_id = u.id
        
        left join (
            select u.id as user_id, sum(sale_sum) as sum, sum(sale_sum) - sum(sale_cost_sum) as sale_sum_diff,  sum(sale_cost_sum) as sale_cost_sum  from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period>= '${firstDayStr}'
            group by u.id
        ) sale_sum on sale_sum.user_id = u.id
        
        left join (
            select u.id as user_id, sum(sale_sum) as sum from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period= '${todayRealStr}'
            group by u.id
        ) sale_sum_today on sale_sum_today.user_id = u.id
        left join(
            select responsible_id,   count(*) filter (where invoice_received) as invoice_received ,count(*) filter (where not invoice_received) as invoice_received_false from (
                select r.id as real_id, r.invoice_received,  r.partner_id, rq.id as contractor_id, includes.com_dep_count, departments.responsible_id, departments.department_id, departments.company_id, departments.company_department_id
                from ordr.realization r  
                left join cstmr.requisite rq on rq.code_1c = r.contractor_code
                left join 
                    ( select contractor_id, count(company_department_id) as com_dep_count from cstmr.company_department_contractor group by 
                    contractor_id
                    ) includes on includes.contractor_id = rq.id
                left join 
                    ( select contractor_id, company_department_id, cd.department_id, cd.company_id, cd.responsible_id from cstmr.company_department_contractor cdc
                        left join cstmr.company_department cd on cd.id = cdc.company_department_id
                    ) departments on 
                    (includes.com_dep_count=1 and departments.contractor_id = rq.id)
                    or
                    (includes.com_dep_count>1 and departments.contractor_id = rq.id and r.partner_id = departments.department_id)
                where rq.requisite_type_id <> 3
             )x group by responsible_id
             
            ) as invoice_received on invoice_received.responsible_id = u.id
        left join (
            select u.id as user_id, sum(outstanding_receivables) as pdz_start  from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period= '${firstDayStr}'
            group by u.id
        ) pdz_start on pdz_start.user_id = u.id
        
        left join (
            select u.id as user_id, sum(outstanding_receivables) as pdz_now  from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period= '${todayRealStr}'
            group by u.id
        ) pdz_now on pdz_now.user_id = u.id
        
        left join (
            select u.id as user_id, sum(sumsale.t) as sum from mngr.user u
            left join cstmr.company_department cd on cd.responsible_id = u.id
            left join
                (
                     select company_department_id, 1 as t,  sum(sale_sum)
                     from reports.company_department_stat_day 
                     where period>= '${firstDayStr}' and company_department_id is not null
                     group by company_department_id having sum(sale_sum)>0
                )
            sumsale on sumsale.company_department_id = cd.id
            group by u.id
        ) clientsWithOrder on clientsWithOrder.user_id = u.id
        where u.show_in_monitor = true and u.active = true
        `;

		try {
			const raw = await this.em.getConnection().execute(sql, []);
			const r = toRows<Record<string, unknown>>(raw);

			const data: StatMonitorAllRowDto[] = r.map(item => {
				const saleCostSum = Number(item.sale_cost_sum ?? 0);
				const fact = Number(item.fact ?? 0);
				const saleSumDiff = Number(item.sale_sum_diff ?? 0);
				const percent = saleCostSum > 0 && fact > 0 ? (saleSumDiff / fact) * 100 : 0;
				return {
					userId: Number(item.user_id ?? 0),
					potential: Number(item.potentail ?? 0),
					plan: Number(item.plan ?? 0),
					fact,
					factToday: Number(item.facttoday ?? 0),
					clientsWithPotential: Number(item.clientswithpotential ?? 0),
					clientsWithPlan: Number(item.plan_count ?? 0),
					clientsWithOrder: Number(item.clientswithorder ?? 0),
					pdzStart: Number(item.pdz_start ?? 0),
					pdzNow: Number(item.pdz_now ?? 0),
					percent,
					invoice_received: Number(item.invoice_received ?? 0),
					invoice_received_false: Number(item.invoice_received_false ?? 0),
				};
			});

			return { response: { data, error: false } };
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			this.logger.error(
				`stat-monitor/all failed: ${message}`,
				err instanceof Error ? err.stack : undefined,
			);
			return {
				response: { data: [], error: true, errorDescription: message },
			};
		}
	}

	/**
	 * GET kpi/stat-monitor/user/:id — детализация по пользователю (KPI). Ответ: массив строк.
	 */
	@Get('kpi/stat-monitor/user/:id')
	async statMonitorUser(@Param('id') id: string): Promise<StatMonitorUserRowDto[]> {
		const userId = Number(id);
		if (!Number.isInteger(userId) || userId < 0) {
			throw new BadRequestException('Invalid user id');
		}

		const firstDay = new Date();
		firstDay.setDate(1);
		firstDay.setHours(0, 0, 0, 0);
		const firstDayStr = ymd(firstDay);

		const sql = `
        select 
        cd.id as id,
        sale_sum.sum as fact, 
        hit_sum.sum as hits, 
        hit_sum.hits_uniq_nal_price as hits_uniq_nal_price, 

        c.id as company_id,
        c.name as company_name,
        cd.company_status_id as company_status_id,
        cd.potential,
        calls.duration calls_duration,
        calls.qty calls_qty,
        cdp.plan_approved as plan
        from cstmr.company_department cd
        left join cstmr.company c on c.id = cd.company_id

        left join (
			select cd.id , sum(c.duration)  duration,count(c.id) as qty
			from cstmr.calls c 
			left join cstmr.contact_person_phone cpp on cpp.phone_number = c.phone_number
			left join cstmr.company_department_contact_person cdcp on cdcp.contact_person_id = cpp.contact_person_id
			left join cstmr.company_department cd on cd.id = cdcp.company_department_id

			where c.dc > '${firstDayStr}' 

			group by cd.id
		) calls on calls.id = cd.id

        left join (
            select cd.id as cdid, sum(sale_sum) as sum
            from cstmr.company_department cd
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period>= '${firstDayStr}'
            group by cd.id
        ) sale_sum on sale_sum.cdid = cd.id

        left join (
            select cd.id as cdid, sum(hit_sum) , sum(hits_uniq_nal_price) hits_uniq_nal_price
            from cstmr.company_department cd
            left join reports.company_department_stat_day cdst on cdst.company_department_id = cd.id
            where cdst.period>= '${firstDayStr}'
            group by cd.id
        ) hit_sum on hit_sum.cdid = cd.id

        left join cstmr.company_department_plan cdp on cdp.company_department_id = cd.id and cdp.period =  '${firstDayStr}'

        where cd.responsible_id = ${Number(userId)} and c.id <>39125
        `;

		try {
			const raw = await this.em.getConnection().execute(sql, []);
			const r = toRows<Record<string, unknown>>(raw);

			const data: StatMonitorUserRowDto[] = r.map(item => {
				const plan = Number(item.plan ?? 0);
				const potential = Number(item.potential ?? 0);
				const fact = Number(item.fact ?? 0);
				const withPlan =
					plan === 0 || potential === 0 || item.plan == null || item.potential == null
						? 'Без плана'
						: 'Планируемые';
				const status = Number(item.company_status_id) === 9 ? 'Разовые' : 'Неразовые';
				return {
					company_department_id: Number(item.id ?? 0),
					company_name: String(item.company_name ?? ''),
					potential,
					hits: Number(item.hits_uniq_nal_price ?? item.hits ?? 0),
					plan,
					fact,
					calls_qty: Number(item.calls_qty ?? 0),
					calls_duration: Number(item.calls_duration ?? 0),
					withPlan,
					status,
				};
			});

			return data;
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			this.logger.error(
				`stat-monitor/user failed: ${message}`,
				err instanceof Error ? err.stack : undefined,
			);
			throw err;
		}
	}

	/**
	 * GET kpi/allowed-sections/:userId — список ID секций, доступных пользователю в KPI (руководитель или user_access_division_site).
	 * 1) Секции, где пользователь — руководитель (head_user_id), плюс все подсекции (дочерние по parent).
	 * 2) Секции из таблицы user_access_division_site (разрешённые к просмотру).
	 * Ответ: массив number[] (sectionIds).
	 */
	@Get('kpi/allowed-sections/:userId')
	async getAllowedSections(@Param('userId') userIdParam: string): Promise<number[]> {
		const userId = parseInt(userIdParam, 10);
		if (!Number.isInteger(userId) || userId < 1) {
			return [];
		}

		const ids = new Set<number>();

		// 1) Секции, где пользователь — руководитель (userHead)
		const headSections = await this.em.find(
			SectionEntity,
			{ userHead: { id: userId } },
			{ fields: ['id'] },
		);
		const headIds = headSections.map(s => s.id);
		headIds.forEach(id => ids.add(id));

		// Все секции с parent для обхода дерева; добавляем подсекции (дочерние) для каждой головной
		const allSections = await this.em.find(
			SectionEntity,
			{},
			{ fields: ['id'], populate: ['parent'] },
		);
		const parentIdToIds = new Map<number, number[]>();
		for (const s of allSections) {
			const pid = s.parent?.id ?? 0;
			if (!parentIdToIds.has(pid)) parentIdToIds.set(pid, []);
			parentIdToIds.get(pid)?.push(s.id);
		}
		// Итеративно добавляем всех потомков секций из ids
		let added = true;
		while (added) {
			added = false;
			for (const s of allSections) {
				if (ids.has(s.id)) continue;
				const pid = s.parent?.id;
				if (pid != null && ids.has(pid)) {
					ids.add(s.id);
					added = true;
				}
			}
		}

		// 2) Секции из user_access_division_site
		const accessRows = await this.em.find(
			UserAccessDivisionEntity,
			{ user: { id: userId } },
			{ fields: ['division'], populate: ['division'] },
		);
		for (const row of accessRows) {
			if (row.division?.id) ids.add(row.division.id);
		}

		return [...ids];
	}
}
