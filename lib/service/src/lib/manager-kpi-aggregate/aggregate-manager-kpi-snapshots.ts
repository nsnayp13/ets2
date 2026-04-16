/**
 * Сводный KPI по списку снимков менеджеров (команда / компания) — та же математика, что
 * `apps/front/.../aggregate-team-kpi-snapshots.ts`, без Nest/GraphQL.
 */
import type { PeriodService } from '../utils/period.service';
import {
	monthlyForecastByWorkDays,
	PORTFOLIO_MEETINGS_ANNUAL_PLAN_COUNT,
} from '../utils/yearly-sales-kpi.util';
import { mergeAbcBreakdownStrings, parseAbcBreakdownString } from './abc-breakdown-merge';
import { KPI_TABLE_NORM } from './kpi-table-norm';
import type {
	ManagerKpiAggregatedReport,
	ManagerKpiBaseLike,
	ManagerKpiMetricsLike,
	ManagerKpiMetricValuesLike,
	ManagerSalesPlanSnapshotForAggregate,
} from './manager-kpi-gql-shapes';

/** Контекст для пересчёта прогнозов «счётных» метрик на уровне команды (не Σ прогнозов менеджеров). */
export type ManagerKpiAggregateForecastContext = {
	periodService: PeriodService;
	now: Date;
};

function roundForecastPercentToTenth(fact: number, plan: number): number | null {
	if (plan <= 0 || !Number.isFinite(fact) || !Number.isFinite(plan)) {
		return null;
	}
	return Math.round((fact / plan) * 1000) / 10;
}

/**
 * Для метрик с потолком по Σ факту/плана/клиентов команды подменяет forecast после стандартного merge.
 */
function applyTeamRecalculatedCountForecasts(
	kpiMetrics: ManagerKpiMetricsLike,
	kpiBase: ManagerKpiBaseLike,
	ctx: ManagerKpiAggregateForecastContext,
): void {
	const { periodService, now } = ctx;

	const setCappedMonthly = (
		row: ManagerKpiMetricValuesLike,
		fact: number,
		plan: number,
		cap: number,
	) => {
		if (plan <= 0) {
			row.forecastFact = null;
			row.forecastPercent = null;
			return;
		}
		const raw = Math.round(monthlyForecastByWorkDays(periodService, fact, now));
		const f = Math.min(raw, Math.max(0, cap));
		row.forecastFact = f;
		row.forecastPercent = roundForecastPercentToTenth(f, plan);
	};

	setCappedMonthly(
		kpiMetrics.callsCurrentBase,
		kpiBase.callsCurrentBaseFactCount,
		kpiBase.callsCurrentBasePlanCount,
		kpiBase.callsCurrentBasePlanCount,
	);
	const callsNewPlanTeam = kpiBase.callsNewClientsPlanCount ?? 0;
	setCappedMonthly(
		kpiMetrics.callsNewClients,
		kpiBase.callsNewClientsFactCount,
		callsNewPlanTeam,
		callsNewPlanTeam,
	);
	setCappedMonthly(
		kpiMetrics.workingKbCategoryA,
		kpiBase.workingKbCategoryAFactCount,
		kpiBase.workingKbCategoryAPlanCount,
		kpiBase.workingKbCategoryAPlanCount,
	);
	setCappedMonthly(
		kpiMetrics.workingKbCategoryB,
		kpiBase.workingKbCategoryBFactCount,
		kpiBase.workingKbCategoryBPlanCount,
		kpiBase.workingKbCategoryBPlanCount,
	);

	const abc = parseAbcBreakdownString(kpiBase.managedPortfolioClientsAbcBreakdown);
	const abcCeiling = (abc.A ?? 0) + (abc.B ?? 0) + (abc.C ?? 0);
	setCappedMonthly(
		kpiMetrics.meetingsCurrentMonthAbc,
		kpiBase.meetingsCurrentMonthAbcFactCount,
		kpiBase.meetingsCurrentMonthAbcPlanCount,
		abcCeiling,
	);
}

const N = KPI_TABLE_NORM;

function sumOptionalPlans(values: (number | null | undefined)[]): number | null {
	let sum = 0;
	let any = false;
	for (const v of values) {
		if (v != null && Number.isFinite(Number(v))) {
			any = true;
			sum += Number(v);
		}
	}
	return any ? sum : null;
}

function metricMergeStandard(
	rows: ManagerKpiMetricValuesLike[],
	lowerIsBetter: boolean,
): ManagerKpiMetricValuesLike {
	const normPlan = rows[0]?.normPlanPercent ?? N.executionPercent;
	let planSum = 0;
	let planAny = false;
	let factSum = 0;
	let forecastFactSum = 0;
	let forecastFactAny = false;
	for (const r of rows) {
		if (r.planAmount != null && Number.isFinite(Number(r.planAmount))) {
			planAny = true;
			planSum += Number(r.planAmount);
		}
		factSum += Number(r.factAmount) || 0;
		if (r.forecastFact != null && Number.isFinite(Number(r.forecastFact))) {
			forecastFactAny = true;
			forecastFactSum += Number(r.forecastFact);
		}
	}
	const normFact = planAny && planSum > 0 ? Math.round((factSum / planSum) * 100) : null;
	const forecastFact = forecastFactAny ? forecastFactSum : null;
	const forecastPercent =
		forecastFact != null && planAny && planSum > 0
			? Math.round((forecastFact / planSum) * 100 * 10) / 10
			: null;
	const normMet =
		normFact == null ? null : lowerIsBetter ? normFact <= normPlan : normFact >= normPlan;
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: planAny ? planSum : null,
		factAmount: factSum,
		forecastFact,
		forecastPercent,
		normPlanPercent: normPlan,
		normFactPercent: normFact,
		factAbcBreakdown: mergeAbcBreakdownStrings(rows.map(r => r.factAbcBreakdown)),
		normMet,
	};
}

/** Свод встреч YTD: как {@link metricMergeStandard}, но прогноз % к Σ годового плана (60 встреч × число менеджеров). */
function metricMergeMeetingsYearToDate(rows: ManagerKpiMetricValuesLike[]): ManagerKpiMetricValuesLike {
	const merged = metricMergeStandard(rows, false);
	const n = rows.length;
	const ff = merged.forecastFact;
	if (ff == null || !Number.isFinite(Number(ff)) || n <= 0) {
		return merged;
	}
	const annualDenominator = PORTFOLIO_MEETINGS_ANNUAL_PLAN_COUNT * n;
	if (annualDenominator > 0) {
		merged.forecastPercent = Math.round((Number(ff) / annualDenominator) * 100 * 10) / 10;
	}
	return merged;
}

/** Свод норма/факт по команде для «обычных» строк KPI (факт/план × 100). */
export function mergeStandardKpiMetricRows(
	rows: ManagerKpiMetricValuesLike[],
	lowerIsBetter: boolean,
): ManagerKpiMetricValuesLike {
	return metricMergeStandard(rows, lowerIsBetter);
}

function metricReceivablesTeam(
	snaps: ManagerSalesPlanSnapshotForAggregate[],
	perUser: ManagerKpiMetricValuesLike[],
): ManagerKpiMetricValuesLike {
	const pdzSum = snaps.reduce(
		(s, x) => s + (Number(x.kpiBase?.receivablesCurrentAmount) || 0),
		0,
	);
	const planSum = perUser.reduce((s, r) => s + (Number(r.planAmount) || 0), 0);
	const normFact = planSum > 0 ? Math.round((pdzSum / planSum) * 100) : null;
	const normMet = normFact == null ? null : normFact <= N.pdzVsRubPlanMaxPercent;
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: planSum > 0 ? planSum : null,
		factAmount: pdzSum,
		normPlanPercent: N.pdzNormPlanTargetPercent,
		normFactPercent: normFact,
		factAbcBreakdown: null,
		normMet,
	};
}

/** ПДЗ по команде: ΣПДЗ / Σ денежного плана ПДЗ × 100, норма из {@link KPI_TABLE_NORM}. */
export function mergeReceivablesPdzTeam(
	snaps: ManagerSalesPlanSnapshotForAggregate[],
	perUserReceivablesRows: ManagerKpiMetricValuesLike[],
): ManagerKpiMetricValuesLike {
	return metricReceivablesTeam(snaps, perUserReceivablesRows);
}

/** Свод «без встреч YTD»: план 0, факт Σ без встреч, норма/факт = охват со встречей по Σ портфеля. */
function metricPortfolioClientsWithoutMeetingsTeam(
	snaps: ManagerSalesPlanSnapshotForAggregate[],
	perUserRows: ManagerKpiMetricValuesLike[],
): ManagerKpiMetricValuesLike {
	let totalClients = 0;
	let withoutSum = 0;
	for (const s of snaps) {
		const b = s.kpiBase;
		if (b == null) {
			continue;
		}
		totalClients += Number(b.managedClientCount) || 0;
		withoutSum += Number(b.portfolioClientsWithoutMeetingsYearToDateCount) || 0;
	}
	const normFact =
		totalClients > 0 ? Math.round(((totalClients - withoutSum) / totalClients) * 100) : null;
	const normPlan = perUserRows[0]?.normPlanPercent ?? N.portfolioWithoutMeetingsMaxPercent;
	const normMet = normFact == null ? null : normFact >= normPlan;
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: 0,
		factAmount: withoutSum,
		normPlanPercent: normPlan,
		normFactPercent: normFact,
		factAbcBreakdown: mergeAbcBreakdownStrings(perUserRows.map(r => r.factAbcBreakdown)),
		normMet,
	};
}

function aggregateKpiBase(snaps: ManagerSalesPlanSnapshotForAggregate[]): ManagerKpiBaseLike {
	const bases = snaps.map(s => s.kpiBase).filter((b): b is ManagerKpiBaseLike => b != null);
	const field = (getter: (b: ManagerKpiBaseLike) => number): number =>
		bases.reduce((s, b) => s + (Number(getter(b)) || 0), 0);
	const opt = (getter: (b: ManagerKpiBaseLike) => number | null | undefined): number | null =>
		sumOptionalPlans(bases.map(getter));

	return {
		__typename: 'ManagerKpiBaseOutput',
		callsCurrentBaseFactCount: field(b => b.callsCurrentBaseFactCount),
		callsCurrentBasePlanCount: field(b => b.callsCurrentBasePlanCount),
		callsNewClientsFactCount: field(b => b.callsNewClientsFactCount),
		callsNewClientsPlanCount: opt(b => b.callsNewClientsPlanCount),
		clientInfoFillFactCount: field(b => b.clientInfoFillFactCount),
		clientInfoFillPlanCount: field(b => b.clientInfoFillPlanCount),
		conversionKbCategoryAFactAmount: field(b => b.conversionKbCategoryAFactAmount),
		conversionKbCategoryAPlanAmount: field(b => b.conversionKbCategoryAPlanAmount),
		conversionKbCategoryBFactAmount: field(b => b.conversionKbCategoryBFactAmount),
		conversionKbCategoryBPlanAmount: field(b => b.conversionKbCategoryBPlanAmount),
		crmTaskHandlingFactCount: field(b => b.crmTaskHandlingFactCount),
		crmTaskHandlingPlanCount: field(b => b.crmTaskHandlingPlanCount),
		fourMonthsPurchaseFactCount: field(b => b.fourMonthsPurchaseFactCount),
		fourMonthsPurchasePlanCount: field(b => b.fourMonthsPurchasePlanCount),
		kpiClientsWithOrderCount: field(b => b.kpiClientsWithOrderCount),
		kpiClientsWithPlanCount: field(b => b.kpiClientsWithPlanCount),
		kpiClientsWithPotentialCount: field(b => b.kpiClientsWithPotentialCount),
		managedClientCount: field(b => b.managedClientCount),
		managedPortfolioClientsAbcBreakdown:
			mergeAbcBreakdownStrings(bases.map(b => b.managedPortfolioClientsAbcBreakdown)) ?? '',
		managedPotentialSum: field(b => b.managedPotentialSum),
		markupMonthlyFactAmount: field(b => b.markupMonthlyFactAmount),
		markupMonthlyPlanAmount: opt(b => b.markupMonthlyPlanAmount),
		meetingsCurrentMonthAbcFactAbcBreakdown:
			mergeAbcBreakdownStrings(bases.map(b => b.meetingsCurrentMonthAbcFactAbcBreakdown)) ??
			'',
		meetingsCurrentMonthAbcFactCount: field(b => b.meetingsCurrentMonthAbcFactCount),
		meetingsCurrentMonthAbcPlanCount: field(b => b.meetingsCurrentMonthAbcPlanCount),
		meetingsYearToDateFactAbcBreakdown:
			mergeAbcBreakdownStrings(bases.map(b => b.meetingsYearToDateFactAbcBreakdown)) ?? '',
		meetingsYearToDateFactCount: field(b => b.meetingsYearToDateFactCount),
		meetingsYearToDatePlanCount: field(b => b.meetingsYearToDatePlanCount),
		portfolioClientsWithoutMeetingsAbcBreakdown:
			mergeAbcBreakdownStrings(
				bases.map(b => b.portfolioClientsWithoutMeetingsAbcBreakdown),
			) ?? '',
		portfolioClientsWithoutMeetingsYearToDateCount: field(
			b => b.portfolioClientsWithoutMeetingsYearToDateCount,
		),
		potentialSalesCorrespondenceFactAmount: field(
			b => b.potentialSalesCorrespondenceFactAmount,
		),
		potentialSalesCorrespondencePlanAmount: field(
			b => b.potentialSalesCorrespondencePlanAmount,
		),
		receivablesCurrentAmount: field(b => b.receivablesCurrentAmount),
		receivablesMonthStartAmount: field(b => b.receivablesMonthStartAmount),
		salesCatchUpTodayPlanAmount: field(b => b.salesCatchUpTodayPlanAmount),
		salesDailyPlanAmount: field(b => b.salesDailyPlanAmount),
		salesFactTodayAmount: field(b => b.salesFactTodayAmount),
		salesForecastAmount: field(b => b.salesForecastAmount),
		salesMonthlyFactAmount: field(b => b.salesMonthlyFactAmount),
		salesMonthlyPlanAmount: opt(b => b.salesMonthlyPlanAmount),
		stmSalesMonthlyFactAmount: field(b => b.stmSalesMonthlyFactAmount),
		stmSalesMonthlyPlanAmount: opt(b => b.stmSalesMonthlyPlanAmount),
		stmSalesForecastAmount: field(b => b.stmSalesForecastAmount),
		workingKbCategoryAFactCount: field(b => b.workingKbCategoryAFactCount),
		workingKbCategoryAPlanCount: field(b => b.workingKbCategoryAPlanCount),
		workingKbCategoryBFactCount: field(b => b.workingKbCategoryBFactCount),
		workingKbCategoryBPlanCount: field(b => b.workingKbCategoryBPlanCount),
	};
}

function aggregateKpiMetrics(snaps: ManagerSalesPlanSnapshotForAggregate[]): ManagerKpiMetricsLike {
	const m = snaps.map(s => s.kpiMetrics).filter((x): x is ManagerKpiMetricsLike => x != null);
	if (m.length === 0) {
		throw new Error('aggregateKpiMetrics: no kpiMetrics');
	}
	const pick = (fn: (x: ManagerKpiMetricsLike) => ManagerKpiMetricValuesLike) => m.map(fn);

	return {
		__typename: 'ManagerKpiMetricsOutput',
		salesMonthly: metricMergeStandard(
			pick(x => x.salesMonthly),
			false,
		),
		markupMonthly: metricMergeStandard(
			pick(x => x.markupMonthly),
			false,
		),
		receivablesVsSales: metricReceivablesTeam(
			snaps,
			pick(x => x.receivablesVsSales),
		),
		stmSalesMonthly: metricMergeStandard(
			pick(x => x.stmSalesMonthly),
			false,
		),
		callsCurrentBase: metricMergeStandard(
			pick(x => x.callsCurrentBase),
			false,
		),
		callsNewClients: metricMergeStandard(
			pick(x => x.callsNewClients),
			false,
		),
		callQuality: metricMergeStandard(
			pick(x => x.callQuality),
			false,
		),
		meetingsYearToDate: metricMergeMeetingsYearToDate(pick(x => x.meetingsYearToDate)),
		meetingsCurrentMonthAbc: metricMergeStandard(
			pick(x => x.meetingsCurrentMonthAbc),
			false,
		),
		portfolioClientsWithoutMeetings: metricPortfolioClientsWithoutMeetingsTeam(
			snaps,
			pick(x => x.portfolioClientsWithoutMeetings),
		),
		salesNewClients: metricMergeStandard(
			pick(x => x.salesNewClients),
			false,
		),
		workingKbCategoryA: metricMergeStandard(
			pick(x => x.workingKbCategoryA),
			false,
		),
		conversionKbCategoryA: metricMergeStandard(
			pick(x => x.conversionKbCategoryA),
			false,
		),
		workingKbCategoryB: metricMergeStandard(
			pick(x => x.workingKbCategoryB),
			false,
		),
		conversionKbCategoryB: metricMergeStandard(
			pick(x => x.conversionKbCategoryB),
			false,
		),
		fourMonthPurchasing: metricMergeStandard(
			pick(x => x.fourMonthPurchasing),
			false,
		),
		potentialVsSales: metricMergeStandard(
			pick(x => x.potentialVsSales),
			false,
		),
		clientCardFill: metricMergeStandard(
			pick(x => x.clientCardFill),
			false,
		),
		crmTaskHandling: metricMergeStandard(
			pick(x => x.crmTaskHandling),
			false,
		),
		salesDailyVsPlanDay: metricMergeStandard(
			pick(x => x.salesDailyVsPlanDay),
			false,
		),
		salesCatchUpVsPlanDay: metricMergeStandard(
			pick(x => x.salesCatchUpVsPlanDay),
			false,
		),
	};
}

function emptyKpiMetricValues(): ManagerKpiMetricValuesLike {
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: null,
		factAmount: 0,
		forecastFact: null,
		forecastPercent: null,
		normPlanPercent: N.executionPercent,
		normFactPercent: null,
		factAbcBreakdown: null,
		normMet: null,
	};
}

function emptyKpiBaseLike(): ManagerKpiBaseLike {
	return {
		__typename: 'ManagerKpiBaseOutput',
		callsCurrentBaseFactCount: 0,
		callsCurrentBasePlanCount: 0,
		callsNewClientsFactCount: 0,
		callsNewClientsPlanCount: null,
		clientInfoFillFactCount: 0,
		clientInfoFillPlanCount: 0,
		conversionKbCategoryAFactAmount: 0,
		conversionKbCategoryAPlanAmount: 0,
		conversionKbCategoryBFactAmount: 0,
		conversionKbCategoryBPlanAmount: 0,
		crmTaskHandlingFactCount: 0,
		crmTaskHandlingPlanCount: 0,
		fourMonthsPurchaseFactCount: 0,
		fourMonthsPurchasePlanCount: 0,
		kpiClientsWithOrderCount: 0,
		kpiClientsWithPlanCount: 0,
		kpiClientsWithPotentialCount: 0,
		managedClientCount: 0,
		managedPortfolioClientsAbcBreakdown: '',
		managedPotentialSum: 0,
		markupMonthlyFactAmount: 0,
		markupMonthlyPlanAmount: null,
		meetingsCurrentMonthAbcFactAbcBreakdown: '',
		meetingsCurrentMonthAbcFactCount: 0,
		meetingsCurrentMonthAbcPlanCount: 0,
		meetingsYearToDateFactAbcBreakdown: '',
		meetingsYearToDateFactCount: 0,
		meetingsYearToDatePlanCount: 0,
		portfolioClientsWithoutMeetingsAbcBreakdown: '',
		portfolioClientsWithoutMeetingsYearToDateCount: 0,
		potentialSalesCorrespondenceFactAmount: 0,
		potentialSalesCorrespondencePlanAmount: 0,
		receivablesCurrentAmount: 0,
		receivablesMonthStartAmount: 0,
		salesCatchUpTodayPlanAmount: 0,
		salesDailyPlanAmount: 0,
		salesFactTodayAmount: 0,
		salesForecastAmount: 0,
		salesMonthlyFactAmount: 0,
		salesMonthlyPlanAmount: null,
		stmSalesMonthlyFactAmount: 0,
		stmSalesMonthlyPlanAmount: null,
		stmSalesForecastAmount: 0,
		workingKbCategoryAFactCount: 0,
		workingKbCategoryAPlanCount: 0,
		workingKbCategoryBFactCount: 0,
		workingKbCategoryBPlanCount: 0,
	};
}

function emptyKpiMetricsLike(): ManagerKpiMetricsLike {
	const z = emptyKpiMetricValues();
	const portfolioZ: ManagerKpiMetricValuesLike = {
		...z,
		normPlanPercent: N.portfolioWithoutMeetingsMaxPercent,
	};
	const pdzZ: ManagerKpiMetricValuesLike = {
		...z,
		normPlanPercent: N.pdzNormPlanTargetPercent,
	};
	return {
		__typename: 'ManagerKpiMetricsOutput',
		salesMonthly: { ...z },
		markupMonthly: { ...z },
		receivablesVsSales: { ...pdzZ },
		stmSalesMonthly: { ...z },
		callsCurrentBase: { ...z },
		callsNewClients: { ...z },
		callQuality: { ...z },
		meetingsYearToDate: { ...z },
		meetingsCurrentMonthAbc: { ...z },
		portfolioClientsWithoutMeetings: { ...portfolioZ },
		salesNewClients: { ...z },
		workingKbCategoryA: { ...z },
		conversionKbCategoryA: { ...z },
		workingKbCategoryB: { ...z },
		conversionKbCategoryB: { ...z },
		fourMonthPurchasing: { ...z },
		potentialVsSales: { ...z },
		clientCardFill: { ...z },
		crmTaskHandling: { ...z },
		salesDailyVsPlanDay: { ...z },
		salesCatchUpVsPlanDay: { ...z },
	};
}

/** Пустой агрегат (например нет строк после фильтра по плану продаж). */
export function emptyManagerKpiAggregatedReport(): ManagerKpiAggregatedReport {
	return {
		__typename: 'ManagerKpiAggregatedReportOutput',
		kpiBase: emptyKpiBaseLike(),
		kpiMetrics: emptyKpiMetricsLike(),
	};
}

/**
 * Агрегирует полные снимки менеджеров в структуру уровня `ManagerKpiAggregatedReportOutput`.
 *
 * @throws Error если `snaps` пустой или ни у одной строки нет `kpiMetrics`
 */
export function aggregateManagerKpiReport(
	snaps: ReadonlyArray<ManagerSalesPlanSnapshotForAggregate>,
	options?: { forecastContext?: ManagerKpiAggregateForecastContext },
): ManagerKpiAggregatedReport {
	if (snaps.length === 0) {
		throw new Error('aggregateManagerKpiReport: empty snaps');
	}
	const kpiBase = aggregateKpiBase([...snaps]);
	const kpiMetrics = aggregateKpiMetrics([...snaps]);
	if (options?.forecastContext != null) {
		applyTeamRecalculatedCountForecasts(kpiMetrics, kpiBase, options.forecastContext);
	}
	return {
		__typename: 'ManagerKpiAggregatedReportOutput',
		kpiBase,
		kpiMetrics,
	};
}

/** Псевдо-userId для строки «команда по секции» в UI (как на фронте). */
export function pseudoUserIdForKpiSection(sectionId: number): number {
	return -Math.abs(sectionId);
}
