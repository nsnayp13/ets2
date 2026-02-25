import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Logger,
	Param,
	Post,
	Query,
	Req,
	UseGuards,
} from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { SectionEntity, UserAccessDivisionEntity, UserEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';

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

	// --- Report endpoints (SQL из Report1.php, index2/client) ---

	/** Парсинг даты: "YYYY-MM-DD" или "YYYY-MM-DD - YYYY-MM-DD". По умолчанию — сегодня. */
	private parseDateRange(dateStr?: string): { start: string; end: string } {
		const today = new Date();
		const startDefault = ymd(today);
		const endDefault = ymd(today);
		if (!dateStr || !dateStr.trim()) {
			return { start: startDefault + ' 00:00:00', end: endDefault + ' 23:59:59' };
		}
		/** Из строки извлекаем YYYY-MM-DD (цифры + нормализация). */
		const toYmd = (s: string): string | null => {
			const digits = s.replace(/\D/g, '');
			if (digits.length >= 8) {
				const y = digits.slice(0, 4);
				const m = digits.slice(4, 6).padStart(2, '0');
				const d = digits.slice(6, 8).padStart(2, '0');
				return `${y}-${m}-${d}`;
			}
			return null;
		};
		// Разделитель только " - " (пробел-дефис-пробел), чтобы не резать по дефисам внутри YYYY-MM-DD
		const sep = ' - ';
		const idx = dateStr.indexOf(sep);
		if (idx !== -1) {
			const part0 = dateStr.slice(0, idx).trim();
			const part1 = dateStr.slice(idx + sep.length).trim();
			if (part0 && part1) {
				const start = toYmd(part0) ?? startDefault;
				const end = toYmd(part1) ?? endDefault;
				return {
					start: start + ' 00:00:00',
					end: end + ' 23:59:59',
				};
			}
		}
		const single = toYmd(dateStr) ?? startDefault;
		return { start: single + ' 00:00:00', end: single + ' 23:59:59' };
	}

	@Get('report/client-orders')
	async reportClientOrders(@Query('key') key?: string): Promise<Record<string, unknown>[]> {
		const clientId = Math.max(0, Number(key) || 0);
		const sql = `select id, price_sum, create_date, status_name from web_api.order_header_list1(NULL, ${clientId}) ORDER BY id desc`;
		const raw = await this.em.getConnection().execute(sql, []);
		return toRows<Record<string, unknown>>(raw);
	}

	@Get('report/client-order-detail')
	async reportClientOrderDetail(@Query('key') key?: string): Promise<Record<string, unknown>[]> {
		const orderId = Math.max(0, Number(key) || 0);
		const sql = `select oi.id, b.code, p.oem, o.name, pr.name as price_name, pr.delivery_days, oi.price as price_oi, oi.qty from ordr.item oi
left join prdt.offer o on oi.offer_id = o.id
left join prdt.product p on o.product_id = p.id
left join prdt.price pr on o.price_id = pr.id
left join prdt.brand b on p.brand_id = b.id
where oi.order_id = ${orderId}`;
		const raw = await this.em.getConnection().execute(sql, []);
		return toRows<Record<string, unknown>>(raw);
	}

	@Get('report/client-basket')
	async reportClientBasket(@Query('key') key?: string): Promise<Record<string, unknown>[]> {
		const clientId = Math.max(0, Number(key) || 0);
		const sql = `select oi.id, oi.dc, b.code, p.oem, o.name, pr.name as price_name, pr.delivery_days, oi.price as price_b, oi.qty, oi.price* oi.qty as basket_price from ordr.item oi
left join ordr.basket bs on oi.basket_id = bs.id
left join prdt.offer o on oi.offer_id = o.id
left join prdt.product p on o.product_id = p.id
left join prdt.price pr on o.price_id = pr.id
left join prdt.brand b on p.brand_id = b.id
where oi.order_id is null and oi.customer_id = ${clientId} and bs.status = 1`;
		const raw = await this.em.getConnection().execute(sql, []);
		return toRows<Record<string, unknown>>(raw);
	}

	@Get('report/client-hits-detail')
	async reportClientHitsDetail(@Query('key') key?: string): Promise<Record<string, unknown>[]> {
		const hitId = Math.max(0, Number(key) || 0);
		const sql = `with ho as (
select ho.hit_id, p.product_id, p.price_id::varchar, b.code brand, pr.oem, ho.coef_calculated, ho.coef_min_markup, ho.price, ho.srok, ho.rest,
ho.id, ho.coef_partner, case when (oi.id)::int is not null then true else false end as in_order from hstry.hit_offer ho
left join prdt.offer p on p.id = ho.offer_id
left join prdt.product pr on pr.id = p.product_id
left join prdt.brand b on b.id = pr.brand_id
left join ordr.item oi on p.id = oi.offer_id and oi.hit_id = ho.hit_id and oi.order_id is not null
where ho.hit_id = ${hitId}
order by ho.id asc
)
select * from ho
union
select null as hit_id, o.product_id, pr.name price_id, b.code brand, p.oem, null coef_calculated, null coef_min_markup, o.price_purchase price,
pr.delivery_days srok, o.rest, null as id, null coef_partner, null in_order
from prdt.offer o
left join prdt.product p on p.id = o.product_id
left join prdt.brand b on b.id = p.brand_id
left join prdt.price pr on pr.id = o.price_id
where product_id in (select product_id from ho group by product_id) and price_id in(315, 530, 300, 523, 522, 501,524,594) and is_actual = true`;
		const raw = await this.em.getConnection().execute(sql, []);
		return toRows<Record<string, unknown>>(raw);
	}

	@Get('report/client-hits')
	async reportClientHits(
		@Query('key') key?: string,
		@Query('date') date?: string,
		@Query('manager') manager?: string,
	): Promise<Record<string, unknown>[]> {
		const { start, end } = this.parseDateRange(date);
		const keyNum = Math.max(0, Number(key) || 0);
		const isManager = manager === 'true' || manager === '1';

		let sql: string;
		if (isManager) {
			sql = `select h.id, h.dc, h.type as type_hit, h.text, h.product_id, h.mobile, x.email, h.customer_id, x.company_name, p.oem,
b.code, ho.price, ho.srok, p1.oem oem_answer, b1.code brand_answer, oi.count_ordered,
cl.name as catalog_name,
case when (oi.count_ordered)::int >0 then true else false end as ordered,
case when (ob.count_basket)::int >0 then true else false end as in_basket
from (
select h.id h_id, min(ho.id) ho_id, c.email, com.name company_name from hstry.hit h
left join hstry.hit_offer ho on ho.hit_id = h.id
left join cstmr.customer c on c.id = h.customer_id
left join cstmr.company_department_account cda on cda.account_id = c.id
left join cstmr.company_department cd on cd.id = cda.company_department_id
left join cstmr.company com on com.id = cd.company_id
where h.dc >= '${start}' and h.dc <= '${end}' and cd.responsible_id = ${keyNum}
group by h.id,c.email, com.name
)x
left join hstry.hit h on h.id = x.h_id
left join hstry.hit_offer ho on x.ho_id = ho.id
left join hstry.hit_catalog hc on hc.hit_id = h.id
left join catalog.catalog_level cl on cl.id = hc.catalog_level_id
left join prdt.product p on h.product_id = p.id
left join prdt.brand b on b.id = p.brand_id
left join prdt.offer o1 on ho.offer_id = o1.id
left join prdt.product p1 on o1.product_id = p1.id
left join prdt.brand b1 on b1.id = p1.brand_id
left join (select hit_id, count(id) as count_ordered from ordr.item where order_id is not null group by hit_id)oi on oi.hit_id = h.id
left join (select hit_id, count(id) as count_basket from ordr.item where status_code='B.' group by hit_id)ob on ob.hit_id = h.id
order by h.id desc`;
		} else {
			sql = `select h.id, h.dc, h.text, h.type as type_hit, h.mobile, h.product_id, x.email, h.customer_id, h.manager_id, x.company_name,
p.oem, b.code, ho.price, ho.srok, p1.oem oem_answer, b1.code brand_answer, oi.count_ordered, p.name as name, u.name as manager_name, u.last_name as manager_last_name,
cl.name as catalog_name,
case when (oi.count_ordered)::int >0 then true else false end as ordered,
case when (ob.count_basket)::int >0 then true else false end as in_basket
from (
select h.id h_id, min(ho.id) ho_id, c.email, com.name company_name from hstry.hit h
left join hstry.hit_offer ho on ho.hit_id = h.id
left join cstmr.customer c on c.id = h.customer_id
left join cstmr.company com on com.id = c.company_id
where h.dc >= '${start}' and h.dc <= '${end}' and h.customer_id = ${keyNum}
group by h.id,c.email, com.name
)x
left join hstry.hit h on h.id = x.h_id
left join mngr.user u on h.manager_id = u.id
left join hstry.hit_offer ho on x.ho_id = ho.id
left join hstry.hit_catalog hc on hc.hit_id = h.id
left join catalog.catalog_level cl on cl.id = hc.catalog_level_id
left join prdt.product p on h.product_id = p.id
left join prdt.brand b on b.id = p.brand_id
left join prdt.offer o1 on ho.offer_id = o1.id
left join prdt.product p1 on o1.product_id = p1.id
left join prdt.brand b1 on b1.id = p1.brand_id
left join lateral (select hit_id, count(id) as count_ordered from ordr.item where hit_id = h.id and order_id is not null group by hit_id)oi on true
left join lateral (select hit_id, count(id) as count_basket from ordr.item where hit_id = h.id and status_code='B.' group by hit_id)ob on true
order by h.id desc`;
		}

		const raw = await this.em.getConnection().execute(sql, []);
		const r = toRows<Record<string, unknown>>(raw);
		for (const row of r) {
			row['exact'] =
				row['oem'] &&
				row['oem'] !== '' &&
				row['oem'] === row['oem_answer'] &&
				row['code'] === row['brand_answer'];
		}
		return r;
	}

	@Get('report/client-list2')
	@UseGuards(AuthGuard)
	async reportClientList2(
		@Query('date') date?: string,
		@Req() req?: { user?: UserEntity },
	): Promise<Record<string, unknown>[]> {
		const userId = Math.max(0, req?.user?.id ?? 0);
		const { start, end } = this.parseDateRange(date);
		const threeMonths = new Date();
		threeMonths.setMonth(threeMonths.getMonth() - 3);
		const threeMonthsStr = ymd(threeMonths) + ' 00:00:00';

		const sql = `
WITH access_departments AS (
  select department_id from membership.user_access_department_site where user_id = ${userId}
  union select partner_id as department_id from mngr.user where id = ${userId}
)
select x.*, geos.geos as geo, department_address.region as dep_region, dep_user.title as department_user_title, usr_ruk.id as department_ruk, service_types.type_ids, coalesce(department_addresses.regions, company_addresses.regions) as regions,
coalesce(department_addresses.cities, company_addresses.cities) as cities, stat.*, basket.basket,
task.date_create as last_task_date, meeting.meeting_date as last_meeting_date,
hasWirksamTable.haswirksam,
company_status.name as company_status_name, potential.potential_approved_date,
potential_rop.potential_rop_date, potential_no_rop.potential_no_rop_date,
coalesce(contractor.contractor_names,'') ||','|| coalesce(contractor.contractor_inns,'') ||','|| coalesce(department_phones.contact_phones,'') ||','|| coalesce(company_phones.contact_phones,'') ||','|| coalesce(x.phone::text,'') as search
from (
  select c.id as id, c.phone, c.discount_type, c.active, com.abc_string, c.status_customer_id, c.dc as date_registration, c.max_query_count, 'customer' as row_type, cd.id as company_department_id,
  c.id as customer_id, com.name as company_name, c.email, com.id as company_id,
  case when com.id is not null then p.id else coalesce(p.id, p1.id) end as department_id,
  case when com.id is not null then u.id else coalesce(u.id, u1.id) end as user_id,
  case when com.id is not null and cda.id is not null then cd.company_status_id when com.id is not null and cda.id is null then com.company_status_id else coalesce(cd.company_status_id, com.company_status_id) end as status_id, cd.potential
  from cstmr.customer c
  left join cstmr.company com on c.company_id = com.id
  left join cstmr.company_department_account cda on cda.account_id = c.id
  left join cstmr.company_department cd on cd.id = cda.company_department_id
  left join mngr.user u on u.id = cd.responsible_id
  left join mngr.user u1 on u1.id = c.user_id
  left join partner.partner p on p.id = cd.department_id
  left join partner.partner p1 on p1.id = c.branch_id
  union
  select (com.id*-1) as id, null as phone, null as discount_type, null as active, com.abc_string, null as status_customer_id, null as date_registration, null as max_query_count, 'company' as row_type,
  cd.id as company_department_id, null as customer_id, com.name as company_name, null as email, com.id as company_id, p.id as department_id, coalesce(u.id, u1.id) as user_id,
  coalesce(cd.company_status_id, com.company_status_id) as status_id, cd.potential
  from cstmr.company com
  left join cstmr.customer c on c.company_id = com.id
  left join cstmr.company_department cd on cd.company_id = com.id
  left join cstmr.company_department_account cda on cda.company_department_id = cd.id
  left join mngr.user u on u.id = cd.responsible_id
  left join mngr.user u1 on u1.id = com.responsible_id
  left join partner.partner p on p.id = cd.department_id
  where (cda.id is null and cd.id is not null) or (c.id is null and cd.id is null)
)x
left join mngr.user usr on usr.id = x.user_id
left join mngr.department dep_user on dep_user.id = usr.department_id
left join mngr.user usr_ruk on usr_ruk.id = dep_user.head_user_id
left join (SELECT cd.id as company_department_id, string_agg(cpp.phone_number::text, ',') as contact_phones FROM cstmr.contact_person_phone cpp left join cstmr.contact_person cp on cp.id = cpp.contact_person_id left join cstmr.company_department_contact_person cdcp on cdcp.contact_person_id = cp.id left join cstmr.company_department cd on cd.id = cdcp.company_department_id GROUP BY cd.id) department_phones on department_phones.company_department_id = x.company_department_id
left join (SELECT c.id as company_id, string_agg(cpp.phone_number::text, ',') as contact_phones FROM cstmr.contact_person_phone cpp left join cstmr.contact_person cp on cp.id = cpp.contact_person_id left join cstmr.company c on c.id = cp.company_id GROUP BY c.id) company_phones on company_phones.company_id = x.company_id
left join (select cdpq.company_department_id as company_department_id, max(date_create) as potential_rop_date from cstmr.company_department_potential_query cdpq left join membership.user_role ur on ur.user_id = cdpq.user_id and ur.role_id = 36 where ur.id is not null and cdpq.accepted is null group by cdpq.company_department_id) potential_rop on potential_rop.company_department_id = x.company_department_id
left join (select cdpq.company_department_id as company_department_id, max(date_create) as potential_no_rop_date from cstmr.company_department_potential_query cdpq left join membership.user_role ur on ur.user_id = cdpq.user_id and ur.role_id = 36 where ur.id is null and cdpq.accepted is null group by cdpq.company_department_id) potential_no_rop on potential_no_rop.company_department_id = x.company_department_id
left join (select cd.id as company_department_id, max(date_create) as potential_approved_date from cstmr.company_department cd left join object_history o on o.entity_name='cstmr.company_department' and property_name='potential' and o.entity_id = cd.id group by cd.id) potential on potential.company_department_id = x.company_department_id
left join cstmr.company_status company_status on company_status.id = x.status_id
left join (SELECT cd.id as company_department_id, string_agg(cts.description::text, ',') as type_ids FROM cstmr.company_department cd INNER JOIN cstmr.company_department_type_service st ON st.company_department_id = cd.id INNER JOIN cstmr.company_type_service cts ON cts.id = st.company_type_service_id GROUP BY cd.id) service_types on service_types.company_department_id = x.company_department_id
left join (SELECT distinct on (cd.id) cd.id as company_department_id, ad.region as region FROM cstmr.company_department cd INNER JOIN cstmr.company_department_address cda ON cda.company_department_id = cd.id INNER JOIN cstmr.address_data ad ON ad.id = cda.address_id left join cstmr.address_relation_type art on art.address_id = ad.id where art.address_type_id = 22) department_address on department_address.company_department_id = x.company_department_id
left join (SELECT cd.id as company_department_id, string_agg(ad.region, ',') as regions, string_agg(ad.city, ',') as cities FROM cstmr.company_department cd INNER JOIN cstmr.company_department_address cda ON cda.company_department_id = cd.id INNER JOIN cstmr.address_data ad ON ad.id = cda.address_id left join cstmr.address_relation_type art on art.address_id = ad.id where art.address_type_id = 22 GROUP BY cd.id) department_addresses on department_addresses.company_department_id = x.company_department_id
left join (SELECT c.id as company_id, string_agg(ad.region, ',') as regions, string_agg(ad.city, ',') as cities FROM cstmr.company c left JOIN cstmr.address_data ad ON ad.company_id = c.id left join cstmr.address_relation_type art on art.address_id = ad.id where art.address_type_id = 22 GROUP BY c.id) company_addresses on company_addresses.company_id = x.company_id
left join (SELECT cd.id as company_department_id, string_agg(ad.geo_lat||' '||ad.geo_lon, ',') as geos FROM cstmr.company_department cd INNER JOIN cstmr.company_department_address cda ON cda.company_department_id = cd.id INNER JOIN cstmr.address_data ad ON ad.id = cda.address_id left join cstmr.address_relation_type art on art.address_id = ad.id where art.address_type_id = 22 GROUP BY cd.id) geos on geos.company_department_id = x.company_department_id
left join (select customer_id, COALESCE(sum(hits_count),0) hits_count, COALESCE(sum(hits_price)) hits_price, COALESCE(sum(hits_uniq_count),0) hits_uniq_count, COALESCE(sum(hits_uniq_price),0) hits_uniq_price, COALESCE(sum(hits_nal_count),0) hits_nal_count, COALESCE(sum(order_uniq_nal_price),0) order_uniq_nal_price, COALESCE(sum(hits_nal_price),0) hits_nal_price, COALESCE(sum(hits_uniq_nal_count),0) hits_uniq_nal_count, COALESCE(sum(hits_uniq_nal_price),0) hits_uniq_nal_price, COALESCE(sum(orders_count),0) orders_count, COALESCE(sum(orders_sum),0) orders_sum, COALESCE(sum(hits_ordered_count),0) hits_ordered_count, COALESCE(sum(hits_ordered_sum),0) hits_ordered_sum, COALESCE(sum(hits_mobile),0) hits_mobile from reports.customer_stat_hits where date>='${start}' and date<='${end}' group by customer_id) stat on x.customer_id = stat.customer_id
left join (select i.customer_id, count(i.id) as basket from ordr.item i left join ordr.basket b on b.id = i.basket_id where i.status_code='B.' and i.order_id is null and i.basket_id is not null and b.status=1 group by i.customer_id) basket on basket.customer_id = x.customer_id
left join (SELECT c.id as company_id, string_agg(rv.title, ',') as contractor_names, string_agg(rv.inn, ',') as contractor_inns FROM cstmr.company c left JOIN cstmr.requisite_view rv ON rv.company_id = c.id GROUP BY c.id) contractor on contractor.company_id = x.company_id
left join (select entity_id, max(date_create) date_create from mngr.task where entity_type_id =2 group by entity_id) task on task.entity_id = x.customer_id
left join (select company_department_id, max(date) meeting_date from cstmr.meeting group by company_department_id) meeting on meeting.company_department_id = x.company_department_id
left join (select i.customer_id, true as haswirksam from ordr.item i left join prdt.offer o on o.id = i.offer_id left join prdt.product p on p.id = o.product_id where p.brand_id = 344903 and i.dc>'${threeMonthsStr}' and i.status_code = 'O.' group by customer_id) hasWirksamTable on hasWirksamTable.customer_id = x.customer_id
where x.department_id in (select * from access_departments) or x.department_id is null or x.user_id = ${userId}
`;
		const raw = await this.em.getConnection().execute(sql, []);
		const data = toRows<Record<string, unknown>>(raw);
		for (const row of data) {
			if (row['row_type'] === 'customer') {
				row['hits_count'] = row['hits_count'] ?? 0;
				row['hits_uniq_count'] = row['hits_uniq_count'] ?? 0;
				row['hits_price'] = row['hits_price'] ?? 0;
				row['hits_uniq_nal_count'] = row['hits_uniq_nal_count'] ?? 0;
				row['orders_count'] = row['orders_count'] ?? 0;
				row['orders_sum'] = row['orders_sum'] ?? 0;
				row['basket'] = row['basket'] ?? 0;
				row['hits_uniq_nal_price'] = row['hits_uniq_nal_price'] ?? 0;
				row['order_uniq_nal_price'] = row['order_uniq_nal_price'] ?? 0;
				row['hits_mobile'] = row['hits_mobile'] ?? 0;
				row['row_type'] = 'customer';
				const hup = Number(row['hits_uniq_nal_price'] ?? 0);
				const os = Number(row['orders_sum'] ?? 0);
				row['converce'] = hup > 0 ? Math.round(100 / (hup / os)) : 0;
			}
		}
		return data;
	}

	// --- Задачи (отчёт «Открыть все задачи», 4 таблицы из Report1.php Deals) ---

	/** Задачи открытые по периоду, type_id=2 (dealsB). Опционально: manager_id — фильтр по исполнителю. */
	@Get('report/deals-b')
	@UseGuards(AuthGuard)
	async reportDealsB(
		@Query('date') date?: string,
		@Query('manager_id') managerId?: string,
	): Promise<Record<string, unknown>[]> {
		const { start, end } = this.parseDateRange(date);
		const mid = managerId != null && managerId !== '' ? parseInt(managerId, 10) : NaN;
		const hasManager = Number.isInteger(mid) && mid > 0;
		const sql = `select t.id, t.title, t.user_id, t.owner_id, t.entity_type_id, t.entity_id, t.date_create, t.date_close, t.date_deadline, t.type,
c.name, cc.email, c1.name as company_name
from mngr.task t
left join cstmr.company c on t.entity_id = c.id and t.entity_type_id = 1
left join cstmr.customer cc on t.entity_id = cc.id and t.entity_type_id = 2
left join cstmr.company c1 on cc.company_id = c1.id and t.entity_type_id = 2
where t.date_create >= ? and t.date_create <= ? and t.date_close is null and t.type_id = 2${hasManager ? ' and t.user_id = ?' : ''}
order by t.id desc`;
		const params: (string | number)[] = [start, end];
		if (hasManager) params.push(mid);
		const raw = await this.em.getConnection().execute(sql, params);
		return this.mapTaskRows(toRows<Record<string, unknown>>(raw));
	}
 
	/** Задачи открытые по исполнителю (dealsMy). Если передан manager_id — фильтр по нему, иначе по текущему пользователю. */
	@Get('report/deals-my')
	@UseGuards(AuthGuard)
	async reportDealsMy(
		@Query('manager_id') managerId?: string,
		@Req() req?: { user?: UserEntity },
	): Promise<Record<string, unknown>[]> {
		const mid = managerId != null && managerId !== '' ? parseInt(managerId, 10) : NaN;
		const userId = Number.isInteger(mid) && mid > 0 ? mid : Math.max(0, req?.user?.id ?? 0);
		const sql = `select t.id, t.title, t.user_id, t.owner_id, t.entity_type_id, t.entity_id, t.date_create, t.date_close, t.date_deadline, t.type,
c.name, cc.email, c1.name as company_name
from mngr.task t
left join cstmr.company c on t.entity_id = c.id and t.entity_type_id = 1
left join cstmr.customer cc on t.entity_id = cc.id and t.entity_type_id = 2
left join cstmr.company c1 on cc.company_id = c1.id and t.entity_type_id = 2
where t.date_close is null and t.user_id = ?
order by t.id desc`;
		const raw = await this.em.getConnection().execute(sql, [userId]);
		return this.mapTaskRows(toRows<Record<string, unknown>>(raw));
	}

	/** Задачи закрытые по периоду, type_id=2 (dealsC). Опционально: manager_id — фильтр по исполнителю. */
	@Get('report/deals-c')
	@UseGuards(AuthGuard)
	async reportDealsC(
		@Query('date') date?: string,
		@Query('manager_id') managerId?: string,
	): Promise<Record<string, unknown>[]> {
		const { start, end } = this.parseDateRange(date);
		const mid = managerId != null && managerId !== '' ? parseInt(managerId, 10) : NaN;
		const hasManager = Number.isInteger(mid) && mid > 0;
		const sql = `select t.id, t.title, t.user_id, t.owner_id, t.entity_type_id, t.entity_id, t.date_create, t.date_close, t.date_deadline, t.type,
c.name, cc.email, c1.name as company_name
from mngr.task t
left join cstmr.company c on t.entity_id = c.id and t.entity_type_id = 1
left join cstmr.customer cc on t.entity_id = cc.id and t.entity_type_id = 2
left join cstmr.company c1 on cc.company_id = c1.id and t.entity_type_id = 2
where t.date_create >= ? and t.date_create <= ? and t.date_close is not null and t.type_id = 2${hasManager ? ' and t.user_id = ?' : ''}
order by t.id desc`;
		const params: (string | number)[] = [start, end];
		if (hasManager) params.push(mid);
		const raw = await this.em.getConnection().execute(sql, params);
		return this.mapTaskRows(toRows<Record<string, unknown>>(raw));
	}

	/** Задачи открытые по периоду, type is null (gettasks). Опционально: manager_id — фильтр по исполнителю. */
	@Get('report/gettasks')
	@UseGuards(AuthGuard)
	async reportGettasks(
		@Query('date') date?: string,
		@Query('manager_id') managerId?: string,
	): Promise<Record<string, unknown>[]> {
		const { start, end } = this.parseDateRange(date);
		const mid = managerId != null && managerId !== '' ? parseInt(managerId, 10) : NaN;
		const hasManager = Number.isInteger(mid) && mid > 0;
		const sql = `select t.id, t.title, t.user_id, t.owner_id, t.entity_type_id, t.entity_id, t.date_create, t.date_close, t.date_deadline, t.type,
c.name, cc.email, c1.name as company_name, coalesce(c.abc_string, c1.abc_string) as abc_string
from mngr.task t
left join cstmr.company c on t.entity_id = c.id and t.entity_type_id = 1
left join cstmr.customer cc on t.entity_id = cc.id and t.entity_type_id = 2
left join cstmr.company c1 on cc.company_id = c1.id and t.entity_type_id = 2
where t.date_create >= ? and t.date_create <= ? and t.date_close is null and t.type is null${hasManager ? ' and t.user_id = ?' : ''}
order by t.id desc`;
		const params: (string | number)[] = [start, end];
		if (hasManager) params.push(mid);
		const raw = await this.em.getConnection().execute(sql, params);
		return this.mapTaskRows(toRows<Record<string, unknown>>(raw));
	}

	/** Задачи закрытые по периоду, type is null (gettasksC). Опционально: manager_id — фильтр по исполнителю. */
	@Get('report/gettasks-c')
	@UseGuards(AuthGuard)
	async reportGettasksC(
		@Query('date') date?: string,
		@Query('manager_id') managerId?: string,
	): Promise<Record<string, unknown>[]> {
		const { start, end } = this.parseDateRange(date);
		const mid = managerId != null && managerId !== '' ? parseInt(managerId, 10) : NaN;
		const hasManager = Number.isInteger(mid) && mid > 0;
		const sql = `select t.id, t.title, t.user_id, t.owner_id, t.entity_type_id, t.entity_id, t.date_create, t.date_close, t.date_deadline, t.type,
c.name, cc.email, c1.name as company_name, coalesce(c.abc_string, c1.abc_string) as abc_string
from mngr.task t
left join cstmr.company c on t.entity_id = c.id and t.entity_type_id = 1
left join cstmr.customer cc on t.entity_id = cc.id and t.entity_type_id = 2
left join cstmr.company c1 on cc.company_id = c1.id and t.entity_type_id = 2
where t.date_create >= ? and t.date_create <= ? and t.date_close is not null and t.type is null${hasManager ? ' and t.user_id = ?' : ''}
order by t.id desc`;
		const params: (string | number)[] = [start, end];
		if (hasManager) params.push(mid);
		const raw = await this.em.getConnection().execute(sql, params);
		return this.mapTaskRows(toRows<Record<string, unknown>>(raw));
	}

	private mapTaskRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
		const now = Date.now() / 1000;
		for (const row of rows) {
			const deadline = row['date_deadline'];
			const close = row['date_close'];
			if (deadline) {
				const deadlineTs = typeof deadline === 'string' ? new Date(deadline).getTime() / 1000 : Number(deadline);
				row['out_of_date'] = close
					? (typeof close === 'string' ? new Date(close).getTime() / 1000 : Number(close)) > deadlineTs
					: now > deadlineTs;
			} else {
				row['out_of_date'] = false;
			}
			const name = row['name'] as string | undefined;
			const email = row['email'] as string | undefined;
			row['client'] = row['entity_type_id'] === 1 ? name ?? '' : email ?? '';
		}
		return rows;
	}
}
