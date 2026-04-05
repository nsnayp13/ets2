/**
 * Сводный снимок «команда по секции» для KPI New: агрегация полных managerSalesPlanSnapshots
 * без нового API. План/факт по строкам таблицы — суммы по сотрудникам; «норма/факт» — как у бэка
 * для типовых строк (факт/план×100), для ПДЗ — ΣПДЗ/Σфакт наценки×100.
 *
 * Ограничения: ABC-строки склеиваются; дневные «догнать план» — сумма дневных планов/фактов команды;
 * заглушки (новые клиенты, качество звонков) дают нули — как у одного сотрудника.
 */
import {
	ManagerKpiBaseOutput,
	ManagerKpiMetricValuesOutput,
	ManagerKpiMetricsOutput,
	ManagerSalesPlanSnapshotOutput,
} from '../../../../../../../common/back-gql/graphql';
import { KPI_TABLE_NORM } from '../kpi-page/constants';

const N = KPI_TABLE_NORM;

function joinAbc(parts: (string | null | undefined)[]): string | null {
	const t = parts.map(p => (p != null ? String(p).trim() : '')).filter(Boolean);
	return t.length ? t.join(' · ') : null;
}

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

/** Свод норма/факт по команде для «обычных» строк KPI (факт/план × 100). */
export function mergeStandardKpiMetricRows(
	rows: ManagerKpiMetricValuesOutput[],
	lowerIsBetter: boolean,
): ManagerKpiMetricValuesOutput {
	return metricMergeStandard(rows, lowerIsBetter);
}

/** ПДЗ по команде: ΣПДЗ / Σфакт наценки × 100, норма из {@link KPI_TABLE_NORM}. */
export function mergeReceivablesPdzTeam(
	snaps: ManagerSalesPlanSnapshotOutput[],
	perUserReceivablesRows: ManagerKpiMetricValuesOutput[],
): ManagerKpiMetricValuesOutput {
	return metricReceivablesTeam(snaps, perUserReceivablesRows);
}

function metricMergeStandard(
	rows: ManagerKpiMetricValuesOutput[],
	lowerIsBetter: boolean,
): ManagerKpiMetricValuesOutput {
	const normPlan = rows[0]?.normPlanPercent ?? N.executionPercent;
	let planSum = 0;
	let planAny = false;
	let factSum = 0;
	for (const r of rows) {
		if (r.planAmount != null && Number.isFinite(Number(r.planAmount))) {
			planAny = true;
			planSum += Number(r.planAmount);
		}
		factSum += Number(r.factAmount) || 0;
	}
	const normFact = planAny && planSum > 0 ? Math.round((factSum / planSum) * 100) : null;
	const normMet =
		normFact == null ? null : lowerIsBetter ? normFact <= normPlan : normFact >= normPlan;
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: planAny ? planSum : null,
		factAmount: factSum,
		normPlanPercent: normPlan,
		normFactPercent: normFact,
		factAbcBreakdown: joinAbc(rows.map(r => r.factAbcBreakdown)),
		normMet,
	};
}

function metricReceivablesTeam(
	snaps: ManagerSalesPlanSnapshotOutput[],
	perUser: ManagerKpiMetricValuesOutput[],
): ManagerKpiMetricValuesOutput {
	const pdzSum = snaps.reduce(
		(s, x) => s + (Number(x.kpiBase?.receivablesCurrentAmount) || 0),
		0,
	);
	const markupSum = snaps.reduce(
		(s, x) => s + (Number(x.kpiBase?.markupMonthlyFactAmount) || 0),
		0,
	);
	const normFact = markupSum > 0 ? Math.round((pdzSum / markupSum) * 100) : null;
	const planSum = perUser.reduce((s, r) => s + (Number(r.planAmount) || 0), 0);
	const normMet = normFact == null ? null : normFact <= N.pdzNormToMarkupFactMaxPercent;
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: planSum > 0 ? planSum : null,
		factAmount: pdzSum,
		normPlanPercent: N.pdzNormToMarkupFactMaxPercent,
		normFactPercent: normFact,
		factAbcBreakdown: null,
		normMet,
	};
}

function aggregateKpiBase(snaps: ManagerSalesPlanSnapshotOutput[]): ManagerKpiBaseOutput {
	const bases = snaps.map(s => s.kpiBase).filter((b): b is ManagerKpiBaseOutput => b != null);
	const field = (getter: (b: ManagerKpiBaseOutput) => number): number =>
		bases.reduce((s, b) => s + (Number(getter(b)) || 0), 0);
	const opt = (getter: (b: ManagerKpiBaseOutput) => number | null | undefined): number | null =>
		sumOptionalPlans(bases.map(getter));

	return {
		__typename: 'ManagerKpiBaseOutput',
		callsCurrentBaseFactCount: field(b => b.callsCurrentBaseFactCount),
		callsCurrentBasePlanCount: field(b => b.callsCurrentBasePlanCount),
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
			joinAbc(bases.map(b => b.managedPortfolioClientsAbcBreakdown)) ?? '',
		managedPotentialSum: field(b => b.managedPotentialSum),
		markupMonthlyFactAmount: field(b => b.markupMonthlyFactAmount),
		markupMonthlyPlanAmount: opt(b => b.markupMonthlyPlanAmount),
		meetingsCurrentMonthAbcFactAbcBreakdown:
			joinAbc(bases.map(b => b.meetingsCurrentMonthAbcFactAbcBreakdown)) ?? '',
		meetingsCurrentMonthAbcFactCount: field(b => b.meetingsCurrentMonthAbcFactCount),
		meetingsCurrentMonthAbcPlanCount: field(b => b.meetingsCurrentMonthAbcPlanCount),
		meetingsYearToDateFactAbcBreakdown:
			joinAbc(bases.map(b => b.meetingsYearToDateFactAbcBreakdown)) ?? '',
		meetingsYearToDateFactCount: field(b => b.meetingsYearToDateFactCount),
		meetingsYearToDatePlanCount: field(b => b.meetingsYearToDatePlanCount),
		portfolioClientsWithoutMeetingsAbcBreakdown:
			joinAbc(bases.map(b => b.portfolioClientsWithoutMeetingsAbcBreakdown)) ?? '',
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

function aggregateKpiMetrics(snaps: ManagerSalesPlanSnapshotOutput[]): ManagerKpiMetricsOutput {
	const m = snaps.map(s => s.kpiMetrics).filter((x): x is ManagerKpiMetricsOutput => x != null);
	if (m.length === 0) {
		throw new Error('aggregateKpiMetrics: no kpiMetrics');
	}
	const pick = (fn: (x: ManagerKpiMetricsOutput) => ManagerKpiMetricValuesOutput) => m.map(fn);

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
		meetingsYearToDate: metricMergeStandard(
			pick(x => x.meetingsYearToDate),
			false,
		),
		meetingsCurrentMonthAbc: metricMergeStandard(
			pick(x => x.meetingsCurrentMonthAbc),
			false,
		),
		portfolioClientsWithoutMeetings: metricMergeStandard(
			pick(x => x.portfolioClientsWithoutMeetings),
			true,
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

/**
 * Собирает один псевдо-снимок для таблицы KPI по списку полных снимков сотрудников секции.
 */
export function aggregateTeamKpiSnapshots(
	snaps: ManagerSalesPlanSnapshotOutput[],
	sectionId: number,
): ManagerSalesPlanSnapshotOutput {
	if (snaps.length === 0) {
		throw new Error('aggregateTeamKpiSnapshots: empty snaps');
	}
	const kpiBase = aggregateKpiBase(snaps);
	const kpiMetrics = aggregateKpiMetrics(snaps);
	return {
		__typename: 'ManagerSalesPlanSnapshotOutput',
		userId: -Math.abs(sectionId),
		kpiBase,
		kpiMetrics,
	} as ManagerSalesPlanSnapshotOutput;
}
