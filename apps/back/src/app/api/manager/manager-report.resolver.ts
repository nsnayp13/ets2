import { Args, Int, Query, Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { BadRequestException, NotFoundException, UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	aggregateManagerKpiReport,
	ClientEntity,
	ClientRepository,
	computeKpiPlanCorrectionEmployeeAlignedWithTeam,
	computeKpiPlanCorrectionTeam,
	emptyManagerKpiAggregatedReport,
	getClientPotentialAbcClass,
	ManagerService,
	managerKpiReportWorkDays,
	PeriodService,
	planReportAuthorIdsForSectionFromUsers,
	RealizationService,
	monthlyForecastByWorkDays,
	portfolioMeetingsPlanCountForCalendarMonth,
	portfolioMeetingsYtdPlanCount,
	yearlyForecastSalesByWorkDays,
	TaskEntity,
	TaskRepository,
	UserEntity,
	MeetingService,
	PlanReportService,
	CallService,
	UserFilterType,
	UserService,
	SectionEntity,
	resolveManagerKpiAllowedSectionIds,
} from '@ets/service';
import { GroupBy, Period } from '@ets/types/ts';
import { attachManagerKpiEnvelope } from './manager-kpi-snapshot.mapper';
import {
	managerKpiAggregatedReportToOutput,
	snapshotHasPositiveMonthlySalesPlan,
} from './manager-kpi-new-team-report.mapper';
import { KpiPlanCorrectionMode } from './model/kpi-plan-correction-mode.enum';
import { ManagerKpiMonthlySalesPointOutput } from './model/manager-kpi-monthly-sales-point.output';
import { ManagerKpiPlanCorrectionMonthRowOutput } from './model/manager-kpi-plan-correction-month-row.output';
import { ManagerKpiPlanCorrectionPerUserAmountOutput } from './model/manager-kpi-plan-correction-per-user-amount.output';
import { ManagerKpiPlanCorrectionRecommendationsInput } from './model/manager-kpi-plan-correction-recommendations.input';
import { ManagerKpiPlanCorrectionRecommendationsOutput } from './model/manager-kpi-plan-correction-recommendations.output';
import { ManagerKpiNewCompanyBlockOutput } from './model/manager-kpi-new-company-block.output';
import { ManagerKpiNewSectionOutput } from './model/manager-kpi-new-section.output';
import { ManagerKpiNewSectionUserOutput } from './model/manager-kpi-new-section-user.output';
import { ManagerKpiNewTeamReportOutput } from './model/manager-kpi-new-team-report.output';
import { ManagerKpiReportWorkDaysOutput } from './model/manager-kpi-report-work-days.output';
import { ManagerKpiWorkDaysCountOutput } from './model/manager-kpi-work-days-count.output';
import { ManagerKpiYearlySalesPlanOutput } from './model/manager-kpi-yearly-sales-plan.output';
import { ManagerReportFilterInput } from './model/manager-report-filter.input';
import { ManagerSalesPlanSnapshotOutput } from './model/manager-sales-plan-snapshot.output';
import { UserOutput } from '../users/model/user.output';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import {
	MANAGER_REPORT_ROLE_IDS,
	MARKUP_PLAN_SHARE,
	STM_SALES_PLAN_SHARE,
	WIRKSAM_BRAND_ID,
	PORTFOLIO_MEETINGS_PLAN_PER_MONTH,
	CALLS_CURRENT_BASE_MIN_DURATION_SEC,
} from './manager-report.constants';
import { callsCurrentBaseFactCountByUserId } from './manager-report-calls.query';
import { AuthGuard } from '../../guards/auth.guard';
import { ComponentRightsCtx, UserCtx } from '../../decorators/context.decorator';

/** Четыре календарных месяца, включая текущий: с 1-го числа (текущий месяц − 3) по конец текущего месяца. */
function fourCalendarMonthsPeriodThroughCurrent(now = new Date()): [Date, Date] {
	const y = now.getFullYear();
	const m = now.getMonth();
	const start = new Date(y, m - 3, 1, 0, 0, 0, 0);
	const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
	return [start, end];
}

/**
 * Четыре полных календарных месяца **до** текущего (текущий месяц не входит):
 * с 1-го числа (текущий месяц − 4) по последний день (текущий месяц − 1).
 * Для KPI «продажи новым»: не было продаж в этом окне ⇒ «новый» при покупке в текущем месяце.
 */
function fourPriorCalendarMonthsBeforeCurrent(now: Date): [Date, Date] {
	const y = now.getFullYear();
	const m = now.getMonth();
	const start = new Date(y, m - 4, 1, 0, 0, 0, 0);
	const end = new Date(y, m, 0, 23, 59, 59, 999);
	return [start, end];
}

function taskResponsibleUserId(task: TaskEntity): number {
	return typeof task.user === 'object' && task.user != null ? task.user.id : 0;
}

function realizationFiniteSum(v: unknown): number {
	const x = Number(v);
	return Number.isFinite(x) ? x : 0;
}

/** Период для встреч за календарный год до конца текущего дня (dateCreate в MeetingRepository.filter). */
function meetingCalendarYearToDatePeriod(now: Date): [Date, Date] {
	const y = now.getFullYear();
	const start = new Date(y, 0, 1, 0, 0, 0, 0);
	const end = new Date(y, now.getMonth(), now.getDate(), 23, 59, 59, 999);
	return [start, end];
}

type MeetingsFactAbcBucket = { A: number; B: number; C: number; N: number };

function emptyMeetingsFactAbcBucket(): MeetingsFactAbcBucket {
	return { A: 0, B: 0, C: 0, N: 0 };
}

function countPotentialAbcFromClients(clients: Iterable<ClientEntity>): MeetingsFactAbcBucket {
	const b = emptyMeetingsFactAbcBucket();
	for (const c of clients) {
		const abc = getClientPotentialAbcClass(c.potential);
		if (abc === 'A') {
			b.A += 1;
		} else if (abc === 'B') {
			b.B += 1;
		} else if (abc === 'C') {
			b.C += 1;
		} else {
			b.N += 1;
		}
	}
	return b;
}

/** Например `A-4;B-3;C-1` — только ненулевые; `N` — potential null (нет класса ABC). */
function formatMeetingsPortfolioFactAbcBreakdown(b: MeetingsFactAbcBucket): string {
	const parts: string[] = [];
	if (b.A > 0) {
		parts.push(`A-${b.A}`);
	}
	if (b.B > 0) {
		parts.push(`B-${b.B}`);
	}
	if (b.C > 0) {
		parts.push(`C-${b.C}`);
	}
	if (b.N > 0) {
		parts.push(`N-${b.N}`);
	}
	return parts.join(';');
}

/**
 * Дневной план продаж (KPI / stat-monitor: planDay): месячный план / число рабочих дней в месяце, округление.
 */
function salesDailyPlanAmount(
	periodService: PeriodService,
	monthlyPlan: number | null | undefined,
	now: Date,
): number {
	if (monthlyPlan == null) {
		return 0;
	}
	const planNum = Number(monthlyPlan);
	if (!Number.isFinite(planNum) || planNum <= 0) {
		return 0;
	}
	const y = now.getFullYear();
	const m = now.getMonth();
	const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
	const monthEnd = new Date(y, m + 1, 0, 0, 0, 0, 0);
	const workDaysInMonth = periodService.getWorkDays(monthStart, monthEnd).length;
	if (workDaysInMonth <= 0) {
		return 0;
	}
	return Math.round(planNum / workDaysInMonth);
}

/**
 * План продаж «на сегодня» с догоном к месяцу: (месячный план − факт MTD) / оставшиеся рабочие дни
 * с сегодня по конец месяца (PeriodService.getWorkDays; сегодня учитывается только если это рабочий день).
 * Если до конца месяца не осталось рабочих дней, а остаток плана > 0 — возвращается весь остаток.
 */
function salesCatchUpTodayPlanAmount(
	periodService: PeriodService,
	monthlyPlan: number | null | undefined,
	factMtd: number,
	now: Date,
): number {
	if (monthlyPlan == null) {
		return 0;
	}
	const planNum = Number(monthlyPlan);
	if (!Number.isFinite(planNum) || planNum <= 0) {
		return 0;
	}
	const factNum = Number(factMtd);
	const f = Number.isFinite(factNum) ? factNum : 0;
	const remaining = Math.max(0, planNum - f);
	if (remaining <= 0) {
		return 0;
	}
	const y = now.getFullYear();
	const m = now.getMonth();
	const monthEnd = new Date(y, m + 1, 0, 0, 0, 0, 0);
	const todayStart = new Date(y, m, now.getDate(), 0, 0, 0, 0);
	const remainingWorkDays = periodService.getWorkDays(todayStart, monthEnd).length;
	if (remainingWorkDays <= 0) {
		return Math.round(remaining);
	}
	return Math.round(remaining / remainingWorkDays);
}

/** Первое число месяца в формате БД (как в `ManagerService.getPlans` / stat-monitor). */
function statMonitorPlanMonthKey(d: Date): string {
	const y = d.getFullYear();
	const mo = String(d.getMonth() + 1).padStart(2, '0');
	return `${y}-${mo}-01`;
}

/** YYYY-MM-DD по локальной дате (как `old-ets` stat-monitor для «сегодня»). */
function ymdLocal(d: Date): string {
	const y = d.getFullYear();
	const mo = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${mo}-${day}`;
}

/** Шаг 7 задачи: не даём сканировать произвольные годы (локальный календарь сервера). */
function assertKpiPlanCorrectionYearAllowed(year: number, now: Date): void {
	const cy = now.getFullYear();
	if (Math.abs(year - cy) > 1) {
		throw new BadRequestException(
			`KPI plan correction: допустимы только год ${cy} и соседние (±1) в локальной TZ сервера.`,
		);
	}
}

/**
 * Граница «текущего» месяца для отчётного года (план текущего месяца уже зафиксирован; перераспределение — только после него).
 * Прошлый год — 12 (все месяцы в прошлом); будущий — 0; текущий календарный год — `Date.getMonth()`.
 */
function currentMonthIndex0ForKpiReportYear(year: number, now: Date): number {
	const cy = now.getFullYear();
	if (year < cy) {
		return 12;
	}
	if (year > cy) {
		return 0;
	}
	return now.getMonth();
}

function buildWorkDaysPerMonthForYear(periodService: PeriodService, year: number): number[] {
	return Array.from({ length: 12 }, (_, m) => {
		const start = new Date(year, m, 1, 0, 0, 0, 0);
		const end = new Date(year, m + 1, 0, 0, 0, 0, 0);
		return periodService.getWorkDays(start, end).length;
	});
}

function sumApprovedFixedMonths(approved: readonly number[], currentMonthIndex0: number): number {
	let s = 0;
	for (let m = 0; m < currentMonthIndex0 && m < 12; m++) {
		s += approved[m] ?? 0;
	}
	return s;
}

function mapKpiPlanCorrectionPerUser(
	rec: Record<string, number>,
): ManagerKpiPlanCorrectionPerUserAmountOutput[] {
	return Object.entries(rec)
		.map(([userIdStr, amount]) => {
			const o = new ManagerKpiPlanCorrectionPerUserAmountOutput();
			o.userId = Number(userIdStr);
			o.amount = amount;
			return o;
		})
		.filter(x => Number.isFinite(x.userId))
		.sort((a, b) => a.userId - b.userId);
}

function mapUserIdCountRows(raw: unknown): Map<number, number> {
	const rows = Array.isArray(raw) ? raw : [];
	const m = new Map<number, number>();
	for (const row of rows as { user_id?: number; cnt?: number | string }[]) {
		const uid = Number(row.user_id);
		const cnt = Number(row.cnt ?? 0);
		if (Number.isFinite(uid)) {
			m.set(uid, cnt);
		}
	}
	return m;
}

function mapManagerKpiReportWorkDaysToOutput(
	shape: ReturnType<typeof managerKpiReportWorkDays>,
): ManagerKpiReportWorkDaysOutput {
	const out = new ManagerKpiReportWorkDaysOutput();
	out.month = Object.assign(new ManagerKpiWorkDaysCountOutput(), shape.month);
	out.year = Object.assign(new ManagerKpiWorkDaysCountOutput(), shape.year);
	return out;
}

function mapMonthlySalesPointsToOutput(
	points: Array<{ month: string; sum: number }>,
): ManagerKpiMonthlySalesPointOutput[] {
	return points.map(p => {
		const o = new ManagerKpiMonthlySalesPointOutput();
		o.month = p.month;
		o.sum = p.sum;
		return o;
	});
}

function buildManagerKpiYearlySalesPlanOutput(
	periodService: PeriodService,
	planSum: number,
	factAmount: number,
	now: Date,
): ManagerKpiYearlySalesPlanOutput {
	const forecastAmount = yearlyForecastSalesByWorkDays(periodService, factAmount, now);
	const o = new ManagerKpiYearlySalesPlanOutput();
	o.planAmount = planSum > 0 ? planSum : null;
	o.factAmount = factAmount;
	o.forecastAmount = forecastAmount;
	o.executionPercent = planSum > 0 ? Math.round((factAmount / planSum) * 100) : null;
	o.forecastPercent = planSum > 0 ? Math.round((forecastAmount / planSum) * 100) : null;
	return o;
}

/**
 * Число подразделений с утверждённым планом на месяц — как `clientsWithPlan` / plan_count в stat-monitor/all.
 */
async function kpiClientsWithPlanCountByUserId(
	em: EntityManager,
	userIds: number[],
	periodFirstDayYmd: string,
): Promise<Map<number, number>> {
	if (userIds.length === 0) {
		return new Map();
	}
	const placeholders = userIds.map(() => '?').join(', ');
	const sql = `
		select cd.responsible_id as user_id, count(distinct cd.id)::int as cnt
		from cstmr.company_department cd
		inner join cstmr.company_department_plan cdp on cdp.company_department_id = cd.id
		where cdp.period = ?
			and cdp.plan_approved is not null
			and cd.responsible_id in (${placeholders})
		group by cd.responsible_id`;
	const raw = await em.getConnection().execute(sql, [periodFirstDayYmd, ...userIds]);
	return mapUserIdCountRows(raw);
}

/**
 * Сумма outstanding_receivables по менеджеру за дату period в company_department_stat_day
 * (портфель: company_department.responsible_id). Как pdz_start / pdz_now в siteapi StatMonitorAll.
 */
async function outstandingReceivablesByUserIdForPeriod(
	em: EntityManager,
	userIds: number[],
	periodYmd: string,
): Promise<Map<number, number>> {
	if (userIds.length === 0) {
		return new Map();
	}
	const placeholders = userIds.map(() => '?').join(', ');
	const sql = `
		select cd.responsible_id as user_id,
			coalesce(sum(cdst.outstanding_receivables), 0)::float as amt
		from cstmr.company_department cd
		inner join reports.company_department_stat_day cdst
			on cdst.company_department_id = cd.id
		where cdst.period = ?
			and cd.responsible_id in (${placeholders})
		group by cd.responsible_id`;
	const raw = await em.getConnection().execute(sql, [periodYmd, ...userIds]);
	const rows = Array.isArray(raw) ? raw : [];
	const m = new Map<number, number>();
	for (const row of rows as { user_id?: number; amt?: number | string }[]) {
		const uid = Number(row.user_id);
		const v = Number(row.amt ?? 0);
		if (Number.isFinite(uid)) {
			m.set(uid, Number.isFinite(v) ? v : 0);
		}
	}
	return m;
}

@Resolver(() => ManagerSalesPlanSnapshotOutput)
// @UseGuards(AuthGuard)
// @Roles(Role.MANAGER, Role.ADMIN)
export class ManagerReportResolver {
	constructor(
		private readonly userService: UserService,
		private readonly managerService: ManagerService,
		private readonly realizationService: RealizationService,
		private readonly clientRepository: ClientRepository,
		private readonly em: EntityManager,
		private readonly periodService: PeriodService,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly taskRepository: TaskRepository,
		private readonly meetingService: MeetingService,
		private readonly planReportService: PlanReportService,
		private readonly callService: CallService,
	) {}

	@Query(() => [ManagerSalesPlanSnapshotOutput], {
		name: 'managerSalesPlanSnapshots',
		description:
			'Планы месяца, summary по авторам и clientIds (текущий месяц и 4 календарных месяца для «купивших»), портфель, ABC по potential.',
	})
	async managerSalesPlanSnapshots(
		@Args('filter', { type: () => ManagerReportFilterInput, nullable: true })
		filter?: ManagerReportFilterInput,
	): Promise<ManagerSalesPlanSnapshotOutput[]> {
		return this.buildManagerSalesPlanSnapshots(filter);
	}

	@Query(() => [Int], {
		name: 'managerKpiAllowedSectionIds',
		description:
			'KPI: id секций, где пользователю можно показывать абсолютные суммы (drawer и т.п.). При праве `kpi_view_sum` — все секции; иначе руководитель/подсекции/access + своя `user.section`.',
	})
	@UseGuards(AuthGuard)
	async managerKpiAllowedSectionIds(
		@UserCtx() user?: UserEntity,
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
	): Promise<number[]> {
		const uid = user?.id;
		if (uid == null || !Number.isFinite(uid) || uid < 1) {
			return [];
		}
		return resolveManagerKpiAllowedSectionIds(this.em, uid, componentRightsKeys);
	}

	@Query(() => ManagerKpiNewTeamReportOutput, {
		name: 'managerKpiNewTeamReport',
		description:
			'KPI New: company и sections (год / KPI месяца / продажи по месяцам YTD), пользователи без полного snapshot; менеджеры с месячным планом продаж > 0',
	})
	async managerKpiNewTeamReport(
		@Args('filter', { type: () => ManagerReportFilterInput, nullable: true })
		filter?: ManagerReportFilterInput,
	): Promise<ManagerKpiNewTeamReportOutput> {
		const now = new Date();
		const allSnapshots = await this.buildManagerSalesPlanSnapshots(filter, now);
		const filtered = allSnapshots.filter(snapshotHasPositiveMonthlySalesPlan);

		const out = new ManagerKpiNewTeamReportOutput();
		out.reportWorkDays = mapManagerKpiReportWorkDaysToOutput(
			managerKpiReportWorkDays(this.periodService, now),
		);

		const companyBlock = new ManagerKpiNewCompanyBlockOutput();
		const companyPlanAmount = this.planReportService.getCompanyYearlySalesPlanAmount();
		const companyPlanWirksam = this.planReportService.getCompanyYearlyWirksamSalesPlanAmount();
		const [companyFactYearly, companyFactWirksam] = await Promise.all([
			this.planReportService.getCompanyYearlySalesFactToDate(now),
			this.planReportService.getCompanyYearlyWirksamSalesFactToDate(now),
		]);
		companyBlock.yearly = buildManagerKpiYearlySalesPlanOutput(
			this.periodService,
			companyPlanAmount,
			companyFactYearly,
			now,
		);
		companyBlock.yearlyWirksam = buildManagerKpiYearlySalesPlanOutput(
			this.periodService,
			companyPlanWirksam,
			companyFactWirksam,
			now,
		);

		const aggForecast = { periodService: this.periodService, now };
		const companyAgg =
			filtered.length === 0
				? emptyManagerKpiAggregatedReport()
				: aggregateManagerKpiReport(filtered, { forecastContext: aggForecast });
		companyBlock.currentMonth = managerKpiAggregatedReportToOutput(companyAgg);

		const companyMonthly = await this.planReportService.getCompanyMonthlySalesSeries(now);
		companyBlock.monthly = mapMonthlySalesPointsToOutput(companyMonthly);
		out.company = companyBlock;

		if (filtered.length === 0) {
			out.sections = [];
			return out;
		}

		const uniqueUserIds = [...new Set(filtered.map(s => s.userId))];
		const [users, planUsers] = await Promise.all([
			this.em.find(UserEntity, { id: { $in: uniqueUserIds } }, {
				populate: ['section.userHead', 'account', 'department', 'photoFile'],
			}),
			this.planReportService.findAllUsersWithSectionForPlanReport(),
		]);

		const userById = new Map(users.map(u => [u.id, u]));

		type SectionAcc = {
			sectionId: number;
			sectionTitle: string;
			headEntity: UserEntity | null;
			snapshots: ManagerSalesPlanSnapshotOutput[];
		};
		const bySectionId = new Map<number, SectionAcc>();
		const sectionFirstSeenOrder: number[] = [];

		for (const snap of filtered) {
			const userEntity = userById.get(snap.userId);
			const sec = userEntity?.section;
			if (sec == null || sec.id == null) {
				continue;
			}
			const sid = sec.id;
			let acc = bySectionId.get(sid);
			if (acc == null) {
				const title = sec.title?.trim() || `Секция ${sid}`;
				const head = sec.userHead ?? null;
				acc = {
					sectionId: sid,
					sectionTitle: title,
					headEntity: head,
					snapshots: [],
				};
				bySectionId.set(sid, acc);
				sectionFirstSeenOrder.push(sid);
			} else if (acc.headEntity == null && sec.userHead != null) {
				acc.headEntity = sec.userHead;
			}
			acc.snapshots.push(snap);
		}

		const sections: ManagerKpiNewSectionOutput[] = [];
		for (const sid of sectionFirstSeenOrder) {
			const acc = bySectionId.get(sid);
			if (acc == null) {
				continue;
			}
			const teamAgg = aggregateManagerKpiReport(acc.snapshots, { forecastContext: aggForecast });
			const sectionOut = new ManagerKpiNewSectionOutput();
			sectionOut.sectionId = acc.sectionId;
			sectionOut.sectionTitle = acc.sectionTitle;
			sectionOut.headUser =
				acc.headEntity != null
					? this.userOutputMapper.entityToOutput(acc.headEntity)
					: null;
			sectionOut.currentMonth = managerKpiAggregatedReportToOutput(teamAgg);

			const sectionPlanRow = this.planReportService.findSectionYearlySalesPlanRow(acc.sectionId);
			const sectionPlanAmount = sectionPlanRow?.plan ?? 0;
			const sectionPlanWirksam =
				this.planReportService.getSectionYearlyWirksamSalesPlanAmount(acc.sectionId);
			const divisionAuthorIds = planReportAuthorIdsForSectionFromUsers(planUsers, acc.sectionId);
			const [sectionFactYearly, sectionFactWirksam, sectionMonthlySeries] = await Promise.all([
				this.planReportService.sumSalesByAuthorsYearToDate(divisionAuthorIds, now),
				this.planReportService.getSectionYearlyWirksamSalesFactToDate(
					acc.sectionId,
					now,
					planUsers,
				),
				this.planReportService.getMonthlySalesSeriesForAuthorIds(divisionAuthorIds, now),
			]);
			sectionOut.yearly = buildManagerKpiYearlySalesPlanOutput(
				this.periodService,
				sectionPlanAmount,
				sectionFactYearly,
				now,
			);
			sectionOut.yearlyWirksam = buildManagerKpiYearlySalesPlanOutput(
				this.periodService,
				sectionPlanWirksam,
				sectionFactWirksam,
				now,
			);
			sectionOut.monthly = mapMonthlySalesPointsToOutput(sectionMonthlySeries);

			sectionOut.users = acc.snapshots.map(snap => {
				const row = new ManagerKpiNewSectionUserOutput();
				const u = userById.get(snap.userId);
				if (u == null) {
					throw new NotFoundException(`User ${snap.userId} not found for KPI section row`);
				}
				row.user = this.userOutputMapper.entityToOutput(u);
				row.currentMonth = managerKpiAggregatedReportToOutput(
					aggregateManagerKpiReport([snap], { forecastContext: aggForecast }),
				);
				return row;
			});
			sections.push(sectionOut);
		}

		out.sections = sections;
		return out;
	}

	@Query(() => ManagerKpiPlanCorrectionRecommendationsOutput, {
		name: 'managerKpiPlanCorrectionRecommendations',
		description:
			'KPI New (drawer): рекомендации по месячным планам относительно траектории годового плана дивизиона (рабочие дни). Фильтр — как у managerKpiNewTeamReport. Год: текущий или ±1; граница fixed/future — локальное «сегодня» на сервере (см. поле currentMonthIndex0 в ответе).',
		nullable: true,
	})
	async managerKpiPlanCorrectionRecommendations(
		@Args('input', { type: () => ManagerKpiPlanCorrectionRecommendationsInput })
		input: ManagerKpiPlanCorrectionRecommendationsInput,
		@Args('filter', { type: () => ManagerReportFilterInput, nullable: true })
		filter?: ManagerReportFilterInput,
	): Promise<ManagerKpiPlanCorrectionRecommendationsOutput | null> {
		const now = new Date();
		assertKpiPlanCorrectionYearAllowed(input.year, now);

		if (input.mode === KpiPlanCorrectionMode.TEAM && input.sectionId == null) {
			throw new BadRequestException('sectionId обязателен для mode=TEAM');
		}
		if (input.mode === KpiPlanCorrectionMode.EMPLOYEE) {
			if (input.userId == null || input.sectionId == null) {
				throw new BadRequestException('userId и sectionId обязательны для mode=EMPLOYEE');
			}
		}

		const memberIds = await this.kpiPlanCorrectionKpiReportSectionMemberUserIds(
			filter,
			input.sectionId!,
			now,
		);
		if (memberIds.length === 0) {
			return null;
		}

		const year = input.year;
		const currentMonthIndex0 = currentMonthIndex0ForKpiReportYear(year, now);
		const workDaysPerMonth = buildWorkDaysPerMonthForYear(this.periodService, year);
		const periodKeys = ManagerService.calendarYearMonthPeriodKeys(year);
		const monthFirstDays = periodKeys.map(
			pk => new Date(Number(pk.slice(0, 4)), Number(pk.slice(5, 7)) - 1, 1),
		);
		const plansByMonth = await this.managerService.getPlansByUserIdsForMonths(
			memberIds,
			monthFirstDays,
		);

		const sectionPlanRow = this.planReportService.findSectionYearlySalesPlanRow(input.sectionId!);
		const divisionYearlyPlan = sectionPlanRow?.plan ?? 0;
		const salesByAuthor = await this.planReportService.getMonthlySalesByAuthorForCalendarYear(
			memberIds,
			year,
		);
		const approvedByUser: Record<string, number[]> = {};
		const factByUser: Record<string, number[]> = {};
		for (const uid of memberIds) {
			const ap: number[] = [];
			for (let m = 0; m < 12; m++) {
				const pk = periodKeys[m];
				const inner = plansByMonth.get(pk);
				const v = inner?.get(uid);
				ap.push(v != null && Number.isFinite(Number(v)) ? Number(v) : 0);
			}
			approvedByUser[String(uid)] = ap;
			factByUser[String(uid)] = salesByAuthor.get(uid) ?? Array.from({ length: 12 }, () => 0);
		}
		const teamResult = computeKpiPlanCorrectionTeam({
			year,
			currentMonthIndex0,
			divisionYearlyPlan,
			workDaysPerMonth,
			approvedByUser,
			factByUser,
			memberUserIds: memberIds.map(String),
		});

		const mapPlanCorrectionRow = (
			r: (typeof teamResult.rows)[0],
			withPerUser: boolean,
		): ManagerKpiPlanCorrectionMonthRowOutput => {
			const row = new ManagerKpiPlanCorrectionMonthRowOutput();
			row.monthIndex0 = r.monthIndex0;
			row.monthKey = r.monthKey;
			row.isFixed = r.isFixed;
			row.workDaysInMonth = r.workDaysInMonth;
			row.approvedMonthlyPlan = r.approvedMonthlyPlan;
			row.factSales = r.factSales;
			row.monthlyTrajectoryTarget = r.monthlyTrajectoryTarget;
			row.cumulativeTrajectoryTarget = r.cumulativeTrajectoryTarget;
			row.cumulativeFactSales = r.cumulativeFactSales;
			row.cumulativeGapVsTrajectory = r.cumulativeGapVsTrajectory;
			row.recommendedMonthlyPlan = r.recommendedMonthlyPlan;
			row.recommendedDailyPlan = r.recommendedDailyPlan;
			row.perUserRecommendedMonthlyPlan = withPerUser
				? mapKpiPlanCorrectionPerUser(r.perUserRecommendedMonthlyPlan)
				: null;
			return row;
		};

		if (input.mode === KpiPlanCorrectionMode.TEAM) {
			const out = new ManagerKpiPlanCorrectionRecommendationsOutput();
			out.year = year;
			out.currentMonthIndex0 = currentMonthIndex0;
			out.yearlyTargetUsed = Math.max(0, divisionYearlyPlan);
			out.workDaysInYear = teamResult.workDaysInYear;
			out.rows = teamResult.rows.map(r => mapPlanCorrectionRow(r, true));
			return out;
		}

		if (!memberIds.includes(input.userId!)) {
			return null;
		}
		const approvedMonthlyPlan = approvedByUser[String(input.userId!)];
		const factMonthlySales = factByUser[String(input.userId!)];
		const teamTotals = Array.from({ length: 12 }, (_, m) => {
			let s = 0;
			for (const uid of memberIds) {
				s += approvedByUser[String(uid)][m] ?? 0;
			}
			return s;
		});
		const monthIndexForShare = currentMonthIndex0 >= 12 ? 11 : currentMonthIndex0;
		const empCur = approvedMonthlyPlan[monthIndexForShare] ?? 0;
		const teamCur = teamTotals[monthIndexForShare] ?? 0;
		const teamRecByMonth = teamResult.rows.map(row => row.recommendedMonthlyPlan);
		const empResult = computeKpiPlanCorrectionEmployeeAlignedWithTeam({
			year,
			currentMonthIndex0,
			divisionYearlyPlan,
			workDaysPerMonth,
			approvedMonthlyPlan,
			factMonthlySales,
			teamRecommendedMonthlyByMonth: teamRecByMonth,
			employeeCurrentMonthPlan: empCur,
			teamCurrentMonthPlan: teamCur,
			employeeFixedApprovedSum: sumApprovedFixedMonths(approvedMonthlyPlan, currentMonthIndex0),
			teamFixedApprovedSum: sumApprovedFixedMonths(teamTotals, currentMonthIndex0),
		});
		const out = new ManagerKpiPlanCorrectionRecommendationsOutput();
		out.year = year;
		out.currentMonthIndex0 = currentMonthIndex0;
		out.yearlyTargetUsed = empResult.yearlyTargetUsed;
		out.workDaysInYear = empResult.workDaysInYear;
		out.rows = empResult.rows.map(r => {
			const row = new ManagerKpiPlanCorrectionMonthRowOutput();
			row.monthIndex0 = r.monthIndex0;
			row.monthKey = r.monthKey;
			row.isFixed = r.isFixed;
			row.workDaysInMonth = r.workDaysInMonth;
			row.approvedMonthlyPlan = r.approvedMonthlyPlan;
			row.factSales = r.factSales;
			row.monthlyTrajectoryTarget = r.monthlyTrajectoryTarget;
			row.cumulativeTrajectoryTarget = r.cumulativeTrajectoryTarget;
			row.cumulativeFactSales = r.cumulativeFactSales;
			row.cumulativeGapVsTrajectory = r.cumulativeGapVsTrajectory;
			row.recommendedMonthlyPlan = r.recommendedMonthlyPlan;
			row.recommendedDailyPlan = r.recommendedDailyPlan;
			row.perUserRecommendedMonthlyPlan = null;
			return row;
		});
		return out;
	}

	/**
	 * Участники секции для рекомендаций: как в `managerKpiNewTeamReport` — активные менеджеры с планом продаж
	 * на текущий месяц > 0 (`snapshotHasPositiveMonthlySalesPlan`), секция пользователя = sectionId.
	 */
	private async kpiPlanCorrectionKpiReportSectionMemberUserIds(
		filter: ManagerReportFilterInput | undefined,
		sectionId: number,
		snapshotNow: Date,
	): Promise<number[]> {
		const allSnapshots = await this.buildManagerSalesPlanSnapshots(filter, snapshotNow);
		const withPlan = allSnapshots.filter(snapshotHasPositiveMonthlySalesPlan);
		if (withPlan.length === 0) {
			return [];
		}
		const snapUserIds = [...new Set(withPlan.map(s => s.userId))];
		const users = await this.em.find(UserEntity, { id: { $in: snapUserIds } }, { populate: ['section'] });
		const byId = new Map(users.map(u => [u.id, u]));
		const out = new Set<number>();
		for (const snap of withPlan) {
			const u = byId.get(snap.userId);
			if (u?.section?.id === sectionId) {
				out.add(snap.userId);
			}
		}
		return [...out].sort((a, b) => a - b);
	}

	private async buildManagerSalesPlanSnapshots(
		filter?: ManagerReportFilterInput,
		snapshotNow: Date = new Date(),
	): Promise<ManagerSalesPlanSnapshotOutput[]> {
		const userFilter: UserFilterType = {
			roleIds: [...MANAGER_REPORT_ROLE_IDS],
			active: true,
			...(filter?.userIds?.length ? { ids: filter.userIds } : {}),
		};

		const ids = (await this.userService.filterUsers(userFilter)).map(u => u.id);
		if (ids.length === 0) {
			return [];
		}
		/** Руководитель секции (`mngr.department.head_user_id`) — личный план встреч (месяц/YTD) не нормируется, 0. */
		const meetingPlanExemptUserIds = new Set<number>();
		if (ids.length > 0) {
			const headedSections = await this.em.find(SectionEntity, {
				userHead: { id: { $in: ids } },
			});
			for (const s of headedSections) {
				const hid = s.userHead?.id;
				if (hid != null) {
					meetingPlanExemptUserIds.add(hid);
				}
			}
		}
		const now = snapshotNow;
		const month = this.periodService.toDate(Period.THIS_MONTH);
		const todayPeriod = this.periodService.toDate(Period.TODAY);
		const fourMonthsPeriod = fourCalendarMonthsPeriodThroughCurrent();
		const priorFourMonthsPeriod = fourPriorCalendarMonthsBeforeCurrent(now);

		const managedClients = await this.clientRepository.filter({ responsibleIds: ids });
		if (managedClients.length > 0) {
			await this.em.populate(managedClients, ['info']);
		}
		const allManagedClientIds = [...new Set(managedClients.map(c => c.id))];
		const planMonthKey = statMonitorPlanMonthKey(now);

		const [
			planByUserId,
			kpiPlanClientCounts,
			factTodayRows,
			factWirksamRows,
			factMonthByAuthorRows,
			clientMonthSalesRows,
			clientFourMonthSalesRows,
			clientPriorFourMonthsSalesRows,
			tasksCreatedInMonth,
			portfolioMeetingsYtd,
			portfolioMeetingsCurrentMonth,
			pdzMonthStartByUserId,
			pdzCurrentByUserId,
			callsCurrentBaseFactByUserId,
			callsNewClientsFactByUserId,
		] = await Promise.all([
			this.managerService.getPlansByUserIdForMonth(month[0]),
			kpiClientsWithPlanCountByUserId(this.em, ids, planMonthKey),
			this.realizationService.summary({
				authorIds: ids,
				period: todayPeriod,
				groupBy: [GroupBy.AUTHOR],
			}),
			this.realizationService.summary({
				authorIds: ids,
				period: month,
				groupBy: [GroupBy.AUTHOR],
				brandIds: [WIRKSAM_BRAND_ID],
			}),
			this.realizationService.summary({
				authorIds: ids,
				period: month,
				groupBy: [GroupBy.AUTHOR],
			}),
			allManagedClientIds.length === 0
				? Promise.resolve([])
				: this.realizationService.summary({
						clientIds: allManagedClientIds,
						period: month,
						groupBy: [GroupBy.CLIENT],
					}),
			allManagedClientIds.length === 0
				? Promise.resolve([])
				: this.realizationService.summary({
						clientIds: allManagedClientIds,
						period: fourMonthsPeriod,
						groupBy: [GroupBy.CLIENT],
					}),
			allManagedClientIds.length === 0
				? Promise.resolve([])
				: this.realizationService.summary({
						clientIds: allManagedClientIds,
						period: priorFourMonthsPeriod,
						groupBy: [GroupBy.CLIENT],
					}),
			this.taskRepository.filter({ userIds: ids, period: month }),
			allManagedClientIds.length === 0
				? Promise.resolve([])
				: this.meetingService.filter({
						clientIds: allManagedClientIds,
						period: meetingCalendarYearToDatePeriod(now),
					}),
			allManagedClientIds.length === 0
				? Promise.resolve([])
				: this.meetingService.filter({
						clientIds: allManagedClientIds,
						period: month,
					}),
			outstandingReceivablesByUserIdForPeriod(this.em, ids, planMonthKey),
			outstandingReceivablesByUserIdForPeriod(this.em, ids, ymdLocal(now)),
			callsCurrentBaseFactCountByUserId(
				this.em,
				ids,
				month,
				CALLS_CURRENT_BASE_MIN_DURATION_SEC,
			),
			this.callService.countPortfolioNewClientsWithQualifyingCallsByUserId(ids, month, month),
		]);

		const clientIdToResponsibleId = new Map<number, number>();
		const clientById = new Map<number, ClientEntity>();
		for (const c of managedClients) {
			clientIdToResponsibleId.set(c.id, c.responsible.id);
			clientById.set(c.id, c);
		}

		const managerIdSet = new Set(ids);
		const meetingsPortfolioFactByUserId = new Map<number, number>();
		const meetingsFactAbcByUserId = new Map<number, MeetingsFactAbcBucket>();
		const portfolioClientIdsWithMeetingYtdByUserId = new Map<number, Set<number>>();
		for (const uid of ids) {
			meetingsFactAbcByUserId.set(uid, emptyMeetingsFactAbcBucket());
			portfolioClientIdsWithMeetingYtdByUserId.set(uid, new Set());
		}
		for (const m of portfolioMeetingsYtd) {
			const cid = typeof m.client === 'object' && m.client != null ? m.client.id : 0;
			const rid = clientIdToResponsibleId.get(cid);
			if (rid != null && managerIdSet.has(rid)) {
				const ytdClients = portfolioClientIdsWithMeetingYtdByUserId.get(rid);
				if (ytdClients != null) {
					ytdClients.add(cid);
				}
				meetingsPortfolioFactByUserId.set(
					rid,
					(meetingsPortfolioFactByUserId.get(rid) ?? 0) + 1,
				);
				const abc = getClientPotentialAbcClass(clientById.get(cid)?.potential);
				const ytdAbcBucket = meetingsFactAbcByUserId.get(rid);
				if (ytdAbcBucket != null) {
					if (abc === 'A') {
						ytdAbcBucket.A += 1;
					} else if (abc === 'B') {
						ytdAbcBucket.B += 1;
					} else if (abc === 'C') {
						ytdAbcBucket.C += 1;
					} else {
						ytdAbcBucket.N += 1;
					}
				}
			}
		}

		const meetingsMonthFactByUserId = new Map<number, number>();
		const meetingsMonthFactAbcByUserId = new Map<number, MeetingsFactAbcBucket>();
		for (const uid of ids) {
			meetingsMonthFactAbcByUserId.set(uid, emptyMeetingsFactAbcBucket());
		}
		for (const m of portfolioMeetingsCurrentMonth) {
			const cid = typeof m.client === 'object' && m.client != null ? m.client.id : 0;
			const rid = clientIdToResponsibleId.get(cid);
			if (rid != null && managerIdSet.has(rid)) {
				meetingsMonthFactByUserId.set(rid, (meetingsMonthFactByUserId.get(rid) ?? 0) + 1);
				const abc = getClientPotentialAbcClass(clientById.get(cid)?.potential);
				const monthAbcBucket = meetingsMonthFactAbcByUserId.get(rid);
				if (monthAbcBucket != null) {
					if (abc === 'A') {
						monthAbcBucket.A += 1;
					} else if (abc === 'B') {
						monthAbcBucket.B += 1;
					} else if (abc === 'C') {
						monthAbcBucket.C += 1;
					} else {
						monthAbcBucket.N += 1;
					}
				}
			}
		}

		const meetingsCumulativePlanCount = portfolioMeetingsYtdPlanCount(
			this.periodService,
			now,
			PORTFOLIO_MEETINGS_PLAN_PER_MONTH,
		);
		/** План: все задачи с date_create в месяце. Факт: подмножество с заполненным date_close (всегда ≤ плана). */
		const crmTasksCreatedInMonthByUserId = new Map<number, number>();
		const crmTasksClosedInMonthByUserId = new Map<number, number>();
		for (const t of tasksCreatedInMonth) {
			const uid = taskResponsibleUserId(t);
			if (!managerIdSet.has(uid)) {
				continue;
			}
			crmTasksCreatedInMonthByUserId.set(
				uid,
				(crmTasksCreatedInMonthByUserId.get(uid) ?? 0) + 1,
			);
			if (t.dateClose != null) {
				crmTasksClosedInMonthByUserId.set(
					uid,
					(crmTasksClosedInMonthByUserId.get(uid) ?? 0) + 1,
				);
			}
		}

		const clientsByResponsibleId = new Map<number, ClientEntity[]>();
		for (const c of managedClients) {
			const rid = c.responsible.id;
			let list = clientsByResponsibleId.get(rid);
			if (!list) {
				list = [];
				clientsByResponsibleId.set(rid, list);
			}
			list.push(c);
		}

		const salesFactTodayByAuthorId = new Map<number, number>();
		for (const row of factTodayRows) {
			if (row.authorId != null) {
				salesFactTodayByAuthorId.set(row.authorId, realizationFiniteSum(row.sum));
			}
		}

		const wirksamFactByAuthorId = new Map<number, number>();
		for (const row of factWirksamRows) {
			if (row.authorId != null) {
				wirksamFactByAuthorId.set(row.authorId, realizationFiniteSum(row.sum));
			}
		}

		/** Продажи и наценка за месяц по автору документа (тот же срез, что план на сотрудника). */
		const salesFactMonthByAuthorId = new Map<number, number>();
		const markupFactMonthByAuthorId = new Map<number, number>();
		for (const r of factMonthByAuthorRows) {
			const aid = r.authorId;
			if (aid == null || !managerIdSet.has(aid)) {
				continue;
			}
			const sum = realizationFiniteSum(r.sum);
			const costsum = realizationFiniteSum((r as { costsum?: unknown }).costsum);
			const rawProfit = (r as { profit?: unknown }).profit;
			const profit =
				rawProfit != null && Number.isFinite(Number(rawProfit))
					? Number(rawProfit)
					: sum - costsum;
			salesFactMonthByAuthorId.set(aid, (salesFactMonthByAuthorId.get(aid) ?? 0) + sum);
			markupFactMonthByAuthorId.set(
				aid,
				(markupFactMonthByAuthorId.get(aid) ?? 0) + profit,
			);
		}

		/** Клиенты портфеля с заказом в месяце — для счётчиков/конверсии по КБ, не для суммы продаж. */
		const clientIdsWithPurchaseInMonth = new Set<number>();
		for (const r of clientMonthSalesRows) {
			const cid = r.clientId;
			if (cid == null) {
				continue;
			}
			const rid = clientIdToResponsibleId.get(cid);
			if (rid == null || !managerIdSet.has(rid)) {
				continue;
			}
			if (realizationFiniteSum(r.sum) > 0) {
				clientIdsWithPurchaseInMonth.add(cid);
			}
		}

		const kpiClientsWithOrderCountByUserId = new Map<number, number>();
		for (const cid of clientIdsWithPurchaseInMonth) {
			const rid = clientIdToResponsibleId.get(cid);
			if (rid != null && managerIdSet.has(rid)) {
				kpiClientsWithOrderCountByUserId.set(
					rid,
					(kpiClientsWithOrderCountByUserId.get(rid) ?? 0) + 1,
				);
			}
		}

		/** Покупка в любом из 4 календарных месяцев до текущего (без текущего). Нет строки в summary ⇒ не покупали. */
		const clientIdsWithPurchaseInPriorFourMonths = new Set<number>();
		for (const r of clientPriorFourMonthsSalesRows) {
			if (r.clientId != null && realizationFiniteSum(r.sum) > 0) {
				clientIdsWithPurchaseInPriorFourMonths.add(r.clientId);
			}
		}

		const salesNewClientsFactByUserId = new Map<number, number>();
		for (const cid of clientIdsWithPurchaseInMonth) {
			if (clientIdsWithPurchaseInPriorFourMonths.has(cid)) {
				continue;
			}
			const rid = clientIdToResponsibleId.get(cid);
			if (rid != null && managerIdSet.has(rid)) {
				salesNewClientsFactByUserId.set(
					rid,
					(salesNewClientsFactByUserId.get(rid) ?? 0) + 1,
				);
			}
		}

		const clientIdsWithPurchaseInFourMonths = new Set<number>();
		for (const r of clientFourMonthSalesRows) {
			if (r.clientId != null && realizationFiniteSum(r.sum) > 0) {
				clientIdsWithPurchaseInFourMonths.add(r.clientId);
			}
		}

		return ids.map(userId => {
			const clients = clientsByResponsibleId.get(userId) ?? [];
			const row = new ManagerSalesPlanSnapshotOutput();
			const planRaw = planByUserId.get(userId);
			const plan =
				planRaw == null ? null : Number.isFinite(Number(planRaw)) ? Number(planRaw) : null;
			row.userId = userId;
			row.salesPlanAmount = plan;
			row.salesFactAmount = realizationFiniteSum(salesFactMonthByAuthorId.get(userId));
			/** Нет положительного факта продаж автора за месяц — месячные денежные прогнозы не экстраполируем. */
			const noMonthSalesByAuthor = !(row.salesFactAmount > 0);
			row.salesFactTodayAmount = realizationFiniteSum(salesFactTodayByAuthorId.get(userId));
			row.salesForecastAmount = noMonthSalesByAuthor
				? 0
				: monthlyForecastByWorkDays(this.periodService, row.salesFactAmount, now);
			row.salesDailyPlanAmount = salesDailyPlanAmount(this.periodService, plan, now);
			row.salesCatchUpTodayPlanAmount = salesCatchUpTodayPlanAmount(
				this.periodService,
				plan,
				row.salesFactAmount,
				now,
			);
			row.outstandingReceivablesMonthStartAmount = pdzMonthStartByUserId.get(userId) ?? 0;
			row.outstandingReceivablesCurrentAmount = pdzCurrentByUserId.get(userId) ?? 0;
			row.markupPlanAmount = plan != null ? plan * MARKUP_PLAN_SHARE : null;
			row.markupFactAmount = realizationFiniteSum(markupFactMonthByAuthorId.get(userId));
			row.markupForecastAmount = noMonthSalesByAuthor
				? 0
				: monthlyForecastByWorkDays(this.periodService, row.markupFactAmount, now);
			row.wirksamSalesPlanAmount = plan != null ? plan * STM_SALES_PLAN_SHARE : null;
			row.wirksamSalesFactAmount = realizationFiniteSum(wirksamFactByAuthorId.get(userId));
			row.wirksamSalesForecastAmount = noMonthSalesByAuthor
				? 0
				: monthlyForecastByWorkDays(this.periodService, row.wirksamSalesFactAmount, now);
			row.managedClientCount = clients.length;
			row.kpiClientsWithPotentialCount = clients.filter(c => (c.potential ?? 0) > 0).length;
			row.kpiClientsWithPlanCount = kpiPlanClientCounts.get(userId) ?? 0;
			row.kpiClientsWithOrderCount = kpiClientsWithOrderCountByUserId.get(userId) ?? 0;
			row.managedPotentialSum = clients.reduce((s, c) => s + (c.potential ?? 0), 0);
			row.potentialSalesCorrespondencePlanAmount = row.managedPotentialSum;
			row.potentialSalesCorrespondenceFactAmount = row.salesFactAmount;

			row.clientInfoFillPlanCount = clients.length;
			row.clientInfoFillFactCount = clients.filter(
				c => c.info != null && c.info.percent === 100,
			).length;

			row.callsCurrentBasePlanCount = clients.length;
			row.callsCurrentBaseFactCount = callsCurrentBaseFactByUserId.get(userId) ?? 0;
			row.callsNewClientsFactCount = callsNewClientsFactByUserId.get(userId) ?? 0;
			row.salesNewClientsFactCount = salesNewClientsFactByUserId.get(userId) ?? 0;

			const clientIdsA: number[] = [];
			const clientIdsB: number[] = [];
			for (const c of clients) {
				const abc = getClientPotentialAbcClass(c.potential);
				if (abc === 'A') {
					clientIdsA.push(c.id);
				} else if (abc === 'B') {
					clientIdsB.push(c.id);
				}
			}
			row.workingKbCategoryAPlanCount = clientIdsA.length;
			row.workingKbCategoryAFactCount = clientIdsA.filter(id =>
				clientIdsWithPurchaseInMonth.has(id),
			).length;
			row.workingKbCategoryBPlanCount = clientIdsB.length;
			row.workingKbCategoryBFactCount = clientIdsB.filter(id =>
				clientIdsWithPurchaseInMonth.has(id),
			).length;

			const clientSetA = new Set(clientIdsA);
			const clientSetB = new Set(clientIdsB);
			let conversionKbAPlan = 0;
			for (const id of clientIdsA) {
				conversionKbAPlan += clientById.get(id)?.potential ?? 0;
			}
			let conversionKbBPlan = 0;
			for (const id of clientIdsB) {
				conversionKbBPlan += clientById.get(id)?.potential ?? 0;
			}
			let conversionKbAFact = 0;
			let conversionKbBFact = 0;
			for (const r of clientMonthSalesRows) {
				const cid = r.clientId;
				if (cid == null) {
					continue;
				}
				const s = realizationFiniteSum(r.sum);
				if (clientSetA.has(cid)) {
					conversionKbAFact += s;
				}
				if (clientSetB.has(cid)) {
					conversionKbBFact += s;
				}
			}
			row.conversionKbCategoryAPlanAmount = conversionKbAPlan;
			row.conversionKbCategoryAFactAmount = conversionKbAFact;
			row.conversionKbCategoryAForecastAmount = noMonthSalesByAuthor
				? 0
				: monthlyForecastByWorkDays(
						this.periodService,
						row.conversionKbCategoryAFactAmount,
						now,
					);
			row.conversionKbCategoryBPlanAmount = conversionKbBPlan;
			row.conversionKbCategoryBFactAmount = conversionKbBFact;
			row.conversionKbCategoryBForecastAmount = noMonthSalesByAuthor
				? 0
				: monthlyForecastByWorkDays(
						this.periodService,
						row.conversionKbCategoryBFactAmount,
						now,
					);

			row.fourMonthsPurchasePlanCount = clients.length;
			row.fourMonthsPurchaseFactCount = clients.filter(c =>
				clientIdsWithPurchaseInFourMonths.has(c.id),
			).length;

			row.crmTaskHandlingPlanCount = crmTasksCreatedInMonthByUserId.get(userId) ?? 0;
			row.crmTaskHandlingFactCount = crmTasksClosedInMonthByUserId.get(userId) ?? 0;

			row.meetingsCurrentMonthAbcPlanCount = meetingPlanExemptUserIds.has(userId)
				? 0
				: portfolioMeetingsPlanCountForCalendarMonth(
						this.periodService,
						now.getFullYear(),
						now.getMonth(),
						PORTFOLIO_MEETINGS_PLAN_PER_MONTH,
					);
			row.meetingsCurrentMonthAbcFactCount = meetingsMonthFactByUserId.get(userId) ?? 0;
			row.meetingsCurrentMonthAbcFactAbcBreakdown = formatMeetingsPortfolioFactAbcBreakdown(
				meetingsMonthFactAbcByUserId.get(userId) ?? emptyMeetingsFactAbcBucket(),
			);

			row.meetingsYtdCumulativePlanCount = meetingPlanExemptUserIds.has(userId)
				? 0
				: meetingsCumulativePlanCount;
			row.meetingsYtdPortfolioFactCount = meetingsPortfolioFactByUserId.get(userId) ?? 0;
			row.meetingsYtdPortfolioFactAbcBreakdown = formatMeetingsPortfolioFactAbcBreakdown(
				meetingsFactAbcByUserId.get(userId) ?? emptyMeetingsFactAbcBucket(),
			);

			const clientIdsWithMeetingYtd =
				portfolioClientIdsWithMeetingYtdByUserId.get(userId) ?? new Set<number>();
			const clientsWithoutMeetingsYtd = clients.filter(
				c => !clientIdsWithMeetingYtd.has(c.id),
			);
			row.managedPortfolioClientsAbcBreakdown = formatMeetingsPortfolioFactAbcBreakdown(
				countPotentialAbcFromClients(clients),
			);
			row.meetingsYtdPortfolioClientsWithoutMeetingsCount = clientsWithoutMeetingsYtd.length;
			row.meetingsYtdPortfolioClientsWithoutMeetingsAbcBreakdown =
				formatMeetingsPortfolioFactAbcBreakdown(
					countPotentialAbcFromClients(clientsWithoutMeetingsYtd),
				);

			attachManagerKpiEnvelope(row, { periodService: this.periodService, now });
			return row;
		});
	}

	@ResolveField(() => UserOutput, {
		description: 'Пользователь (менеджер), по которому строка отчёта',
	})
	async manager(@Parent() parent: ManagerSalesPlanSnapshotOutput): Promise<UserOutput> {
		const loader = this.fkDataLoader.create(UserEntity);
		const userEntity = await loader.load(parent.userId);
		if (userEntity == null) {
			throw new NotFoundException(`User ${parent.userId} not found`);
		}
		return this.userOutputMapper.entityToOutput(userEntity);
	}
}
