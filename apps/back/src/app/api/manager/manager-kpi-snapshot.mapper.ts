import {
	monthlyForecastByWorkDays,
	parseAbcBreakdownString,
	type PeriodService,
	yearlyForecastSalesByWorkDays,
} from '@ets/service';
import {
	KPI_METRIC_NORM_PERCENT,
	kpiCallsNewClientsPlanCountFromMonthlySalesPlanRub,
	kpiSalesNewClientsPlanCountFromMonthlySalesPlanRub,
	PDZ_TO_SALES_PLAN_SHARE,
	PORTFOLIO_MEETINGS_ANNUAL_PLAN_COUNT,
} from './manager-report.constants';
import { ManagerKpiBaseOutput } from './model/manager-kpi-base.output';
import { ManagerKpiCardStripOutput } from './model/manager-kpi-card-strip.output';
import { ManagerKpiMetricValuesOutput } from './model/manager-kpi-metric-values.output';
import { ManagerKpiMetricsOutput } from './model/manager-kpi-metrics.output';
import { ManagerSalesPlanSnapshotOutput } from './model/manager-sales-plan-snapshot.output';

function pctFactOverPlan(plan: number | null | undefined, fact: number): number | null {
	const p = Number(plan);
	if (!Number.isFinite(p) || p <= 0) {
		return null;
	}
	return Math.round((fact / p) * 100);
}

function roundToSingleDecimal(value: number): number {
	return Math.round(value * 10) / 10;
}

/** Факт для GraphQL Float!/Int!: не null/NaN в ответе (вместо этого 0). */
function kpiFiniteFact(n: unknown): number {
	const x = Number(n);
	return Number.isFinite(x) ? x : 0;
}

function kpiFiniteFactInt(n: unknown): number {
	const x = Math.trunc(Number(n));
	return Number.isFinite(x) ? Math.max(0, x) : 0;
}

/** Потолок встреч A/B/C в месяце: число клиентов портфеля в классах A+B+C. */
function portfolioAbcClientCeilingCount(row: ManagerSalesPlanSnapshotOutput): number {
	const b = parseAbcBreakdownString(row.managedPortfolioClientsAbcBreakdown);
	return (b.A ?? 0) + (b.B ?? 0) + (b.C ?? 0);
}

export type ManagerKpiSnapshotForecastContext = {
	periodService: PeriodService;
	now: Date;
};

function forecastPercentOverPlan(
	plan: number | null | undefined,
	forecastFact: number | null | undefined,
): number | null {
	const p = Number(plan);
	const f = Number(forecastFact);
	if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(f) || f < 0) {
		return null;
	}
	return roundToSingleDecimal((f / p) * 100);
}

function normMetHigher(normFact: number | null, threshold: number): boolean | null {
	if (normFact == null) {
		return null;
	}
	return normFact >= threshold;
}

function normMetLower(normFact: number | null, threshold: number): boolean | null {
	if (normFact == null) {
		return null;
	}
	return normFact <= threshold;
}

function metricFromPlanFact(
	plan: number | null | undefined,
	fact: number,
	normPlanPct: number,
	lowerIsBetter: boolean,
	abc?: string | null,
	forecastFact?: number | null,
	/** Если задано, `forecastPercent` = прогноз / это значение (план для строки остаётся `plan`). */
	forecastPercentPlan?: number | null,
): ManagerKpiMetricValuesOutput {
	const factN = kpiFiniteFact(fact);
	const normFact = pctFactOverPlan(plan, factN);
	const m = new ManagerKpiMetricValuesOutput();
	m.planAmount = plan ?? null;
	m.factAmount = factN;
	m.forecastFact = forecastFact ?? null;
	const planForForecastPct = forecastPercentPlan ?? plan;
	m.forecastPercent = forecastPercentOverPlan(planForForecastPct, forecastFact);
	m.normPlanPercent = normPlanPct;
	m.normFactPercent = normFact;
	m.factAbcBreakdown = abc ?? null;
	m.normMet = lowerIsBetter
		? normMetLower(normFact, normPlanPct)
		: normMetHigher(normFact, normPlanPct);
	return m;
}

function stubMetric(normPlanPct: number): ManagerKpiMetricValuesOutput {
	const m = new ManagerKpiMetricValuesOutput();
	m.planAmount = 0;
	m.factAmount = 0;
	m.forecastFact = null;
	m.forecastPercent = null;
	m.normPlanPercent = normPlanPct;
	m.normFactPercent = null;
	m.factAbcBreakdown = null;
	m.normMet = null;
	return m;
}

function pdzMetric(row: ManagerSalesPlanSnapshotOutput): ManagerKpiMetricValuesOutput {
	const salesPlan = row.salesPlanAmount;
	const pdzPlan =
		salesPlan != null && Number.isFinite(Number(salesPlan)) && Number(salesPlan) > 0
			? Math.round(Number(salesPlan) * PDZ_TO_SALES_PLAN_SHARE)
			: null;
	const pdzFact = kpiFiniteFact(row.outstandingReceivablesCurrentAmount);
	const normFact =
		pdzPlan != null && pdzPlan > 0 ? Math.round((pdzFact / pdzPlan) * 100) : null;
	const m = new ManagerKpiMetricValuesOutput();
	m.planAmount = pdzPlan;
	m.factAmount = pdzFact;
	m.forecastFact = null;
	m.forecastPercent = null;
	m.normPlanPercent = KPI_METRIC_NORM_PERCENT.PDZ_NORM_PLAN_TARGET_PERCENT;
	m.normFactPercent = normFact;
	m.factAbcBreakdown = null;
	m.normMet = normMetLower(normFact, KPI_METRIC_NORM_PERCENT.PDZ_VS_RUB_PLAN_MAX_PERCENT);
	return m;
}

/**
 * План = 0 (цель — ни у кого нет «без встреч»). Факт = число клиентов без встречи YTD.
 * норма/факт = доля клиентов **со** встречей YTD, %; норма/план = минимальный охват (≥).
 */
function portfolioClientsWithoutMeetingsMetric(
	row: ManagerSalesPlanSnapshotOutput,
): ManagerKpiMetricValuesOutput {
	const total = kpiFiniteFactInt(row.managedClientCount);
	const without = kpiFiniteFactInt(row.meetingsYtdPortfolioClientsWithoutMeetingsCount);
	const normFact =
		total > 0 ? Math.round(((total - without) / total) * 100) : null;
	const threshold = KPI_METRIC_NORM_PERCENT.PORTFOLIO_WITHOUT_MEETINGS;
	const m = new ManagerKpiMetricValuesOutput();
	m.planAmount = 0;
	m.factAmount = without;
	m.forecastFact = null;
	m.forecastPercent = null;
	m.normPlanPercent = threshold;
	m.normFactPercent = normFact;
	m.factAbcBreakdown = row.meetingsYtdPortfolioClientsWithoutMeetingsAbcBreakdown || null;
	m.normMet = normMetHigher(normFact, threshold);
	return m;
}

export function buildManagerKpiBase(row: ManagerSalesPlanSnapshotOutput): ManagerKpiBaseOutput {
	const b = new ManagerKpiBaseOutput();
	b.salesMonthlyPlanAmount = row.salesPlanAmount ?? null;
	b.salesMonthlyFactAmount = kpiFiniteFact(row.salesFactAmount);
	b.salesFactTodayAmount = kpiFiniteFact(row.salesFactTodayAmount);
	b.salesForecastAmount = kpiFiniteFact(row.salesForecastAmount);
	b.salesDailyPlanAmount = kpiFiniteFact(row.salesDailyPlanAmount);
	b.salesCatchUpTodayPlanAmount = kpiFiniteFact(row.salesCatchUpTodayPlanAmount);

	b.markupMonthlyPlanAmount = row.markupPlanAmount ?? null;
	b.markupMonthlyFactAmount = kpiFiniteFact(row.markupFactAmount);

	b.stmSalesMonthlyPlanAmount = row.wirksamSalesPlanAmount ?? null;
	b.stmSalesMonthlyFactAmount = kpiFiniteFact(row.wirksamSalesFactAmount);
	b.stmSalesForecastAmount = kpiFiniteFact(row.wirksamSalesForecastAmount);

	b.receivablesCurrentAmount = kpiFiniteFact(row.outstandingReceivablesCurrentAmount);
	b.receivablesMonthStartAmount = kpiFiniteFact(row.outstandingReceivablesMonthStartAmount);

	b.managedClientCount = kpiFiniteFactInt(row.managedClientCount);
	b.managedPotentialSum = kpiFiniteFact(row.managedPotentialSum);
	b.kpiClientsWithPotentialCount = kpiFiniteFactInt(row.kpiClientsWithPotentialCount);
	b.kpiClientsWithPlanCount = kpiFiniteFactInt(row.kpiClientsWithPlanCount);
	b.kpiClientsWithOrderCount = kpiFiniteFactInt(row.kpiClientsWithOrderCount);
	b.managedPortfolioClientsAbcBreakdown = row.managedPortfolioClientsAbcBreakdown;

	b.meetingsYearToDatePlanCount = kpiFiniteFactInt(row.meetingsYtdCumulativePlanCount);
	b.meetingsYearToDateFactCount = kpiFiniteFactInt(row.meetingsYtdPortfolioFactCount);
	b.meetingsYearToDateFactAbcBreakdown = row.meetingsYtdPortfolioFactAbcBreakdown;

	b.meetingsCurrentMonthAbcPlanCount = kpiFiniteFactInt(row.meetingsCurrentMonthAbcPlanCount);
	b.meetingsCurrentMonthAbcFactCount = kpiFiniteFactInt(row.meetingsCurrentMonthAbcFactCount);
	b.meetingsCurrentMonthAbcFactAbcBreakdown = row.meetingsCurrentMonthAbcFactAbcBreakdown;

	b.portfolioClientsWithoutMeetingsYearToDateCount = kpiFiniteFactInt(
		row.meetingsYtdPortfolioClientsWithoutMeetingsCount,
	);
	b.portfolioClientsWithoutMeetingsAbcBreakdown =
		row.meetingsYtdPortfolioClientsWithoutMeetingsAbcBreakdown;

	b.callsCurrentBasePlanCount = kpiFiniteFactInt(row.callsCurrentBasePlanCount);
	b.callsCurrentBaseFactCount = kpiFiniteFactInt(row.callsCurrentBaseFactCount);
	b.callsNewClientsPlanCount = kpiCallsNewClientsPlanCountFromMonthlySalesPlanRub(
		row.salesPlanAmount,
	);
	b.callsNewClientsFactCount = kpiFiniteFactInt(row.callsNewClientsFactCount);

	b.conversionKbCategoryAPlanAmount = kpiFiniteFact(row.conversionKbCategoryAPlanAmount);
	b.conversionKbCategoryAFactAmount = kpiFiniteFact(row.conversionKbCategoryAFactAmount);
	b.conversionKbCategoryBPlanAmount = kpiFiniteFact(row.conversionKbCategoryBPlanAmount);
	b.conversionKbCategoryBFactAmount = kpiFiniteFact(row.conversionKbCategoryBFactAmount);

	b.workingKbCategoryAPlanCount = kpiFiniteFactInt(row.workingKbCategoryAPlanCount);
	b.workingKbCategoryAFactCount = kpiFiniteFactInt(row.workingKbCategoryAFactCount);
	b.workingKbCategoryBPlanCount = kpiFiniteFactInt(row.workingKbCategoryBPlanCount);
	b.workingKbCategoryBFactCount = kpiFiniteFactInt(row.workingKbCategoryBFactCount);

	b.fourMonthsPurchasePlanCount = kpiFiniteFactInt(row.fourMonthsPurchasePlanCount);
	b.fourMonthsPurchaseFactCount = kpiFiniteFactInt(row.fourMonthsPurchaseFactCount);

	b.potentialSalesCorrespondencePlanAmount = kpiFiniteFact(
		row.potentialSalesCorrespondencePlanAmount,
	);
	b.potentialSalesCorrespondenceFactAmount = kpiFiniteFact(
		row.potentialSalesCorrespondenceFactAmount,
	);

	b.clientInfoFillPlanCount = kpiFiniteFactInt(row.clientInfoFillPlanCount);
	b.clientInfoFillFactCount = kpiFiniteFactInt(row.clientInfoFillFactCount);

	b.crmTaskHandlingPlanCount = kpiFiniteFactInt(row.crmTaskHandlingPlanCount);
	b.crmTaskHandlingFactCount = kpiFiniteFactInt(row.crmTaskHandlingFactCount);
	return b;
}

export function buildManagerKpiMetrics(
	row: ManagerSalesPlanSnapshotOutput,
	forecastCtx?: ManagerKpiSnapshotForecastContext | null,
): ManagerKpiMetricsOutput {
	const out = new ManagerKpiMetricsOutput();
	const n95 = KPI_METRIC_NORM_PERCENT.EXECUTION;

	out.salesMonthly = metricFromPlanFact(
		row.salesPlanAmount ?? null,
		row.salesFactAmount,
		n95,
		false,
		null,
		row.salesForecastAmount,
	);
	// План наценки = 35% от плана продаж (resolver); норма/план = 95%; норма/факт = факт/план×100.
	out.markupMonthly = metricFromPlanFact(
		row.markupPlanAmount ?? null,
		row.markupFactAmount,
		n95,
		false,
		null,
		row.markupForecastAmount,
	);
	out.receivablesVsSales = pdzMetric(row);
	// План СТМ = 30% от плана продаж (resolver); норма/план = 95%; норма/факт = факт/план×100.
	out.stmSalesMonthly = metricFromPlanFact(
		row.wirksamSalesPlanAmount ?? null,
		row.wirksamSalesFactAmount,
		n95,
		false,
		null,
		row.wirksamSalesForecastAmount,
	);

	// План = все клиенты портфеля менеджера; прогноз — экстраполяция MTD, cap ≤ плана (число клиентов).
	const callsPlan = row.callsCurrentBasePlanCount;
	const callsFact = row.callsCurrentBaseFactCount;
	const callsForecast =
		forecastCtx != null && callsPlan > 0
			? Math.min(
					Math.round(
						monthlyForecastByWorkDays(forecastCtx.periodService, callsFact, forecastCtx.now),
					),
					callsPlan,
				)
			: undefined;
	out.callsCurrentBase = metricFromPlanFact(
		callsPlan,
		callsFact,
		n95,
		false,
		null,
		callsForecast,
	);
	const callsNewPlan = kpiCallsNewClientsPlanCountFromMonthlySalesPlanRub(row.salesPlanAmount);
	const callsNewFact = row.callsNewClientsFactCount;
	const callsNewForecast =
		forecastCtx != null && callsNewPlan != null && callsNewPlan > 0
			? Math.min(
					Math.round(
						monthlyForecastByWorkDays(forecastCtx.periodService, callsNewFact, forecastCtx.now),
					),
					callsNewPlan,
				)
			: undefined;
	out.callsNewClients = metricFromPlanFact(
		callsNewPlan,
		callsNewFact,
		n95,
		false,
		null,
		callsNewForecast,
	);
	out.callQuality = stubMetric(KPI_METRIC_NORM_PERCENT.CALL_QUALITY);

	const ytdPlan = row.meetingsYtdCumulativePlanCount;
	const ytdFact = row.meetingsYtdPortfolioFactCount;
	// Прогноз YTD по рабочим дням года — даже при плане 0 (руководитель секции без личной нормы встреч).
	const ytdForecast =
		forecastCtx != null
			? yearlyForecastSalesByWorkDays(forecastCtx.periodService, ytdFact, forecastCtx.now)
			: undefined;
	out.meetingsYearToDate = metricFromPlanFact(
		ytdPlan,
		ytdFact,
		n95,
		false,
		row.meetingsYtdPortfolioFactAbcBreakdown || null,
		ytdForecast,
		PORTFOLIO_MEETINGS_ANNUAL_PLAN_COUNT,
	);

	const mAbcPlan = row.meetingsCurrentMonthAbcPlanCount;
	const mAbcFact = row.meetingsCurrentMonthAbcFactCount;
	const mAbcCeiling = portfolioAbcClientCeilingCount(row);
	const mAbcForecast =
		forecastCtx != null
			? Math.min(
					Math.round(
						monthlyForecastByWorkDays(forecastCtx.periodService, mAbcFact, forecastCtx.now),
					),
					mAbcCeiling,
				)
			: undefined;
	out.meetingsCurrentMonthAbc = metricFromPlanFact(
		mAbcPlan,
		mAbcFact,
		n95,
		false,
		row.meetingsCurrentMonthAbcFactAbcBreakdown || null,
		mAbcForecast,
	);

	out.portfolioClientsWithoutMeetings = portfolioClientsWithoutMeetingsMetric(row);

	const newClientsPlan = kpiSalesNewClientsPlanCountFromMonthlySalesPlanRub(row.salesPlanAmount);
	const newClientsFact = row.salesNewClientsFactCount;
	const newClientsForecast =
		forecastCtx != null && newClientsPlan != null && newClientsPlan > 0
			? Math.round(
					monthlyForecastByWorkDays(forecastCtx.periodService, newClientsFact, forecastCtx.now),
				)
			: undefined;
	out.salesNewClients = metricFromPlanFact(
		newClientsPlan,
		newClientsFact,
		KPI_METRIC_NORM_PERCENT.NEW_CLIENT_SALES,
		false,
		null,
		newClientsForecast,
	);
	// План = все клиенты класса A; прогноз MTD с cap ≤ плана (число клиентов A).
	const wkAPlan = row.workingKbCategoryAPlanCount;
	const wkAFact = row.workingKbCategoryAFactCount;
	const wkAForecast =
		forecastCtx != null && wkAPlan > 0
			? Math.min(
					Math.round(
						monthlyForecastByWorkDays(forecastCtx.periodService, wkAFact, forecastCtx.now),
					),
					wkAPlan,
				)
			: undefined;
	out.workingKbCategoryA = metricFromPlanFact(
		wkAPlan,
		wkAFact,
		KPI_METRIC_NORM_PERCENT.WORKING_KB,
		false,
		null,
		wkAForecast,
	);
	// План = сумма потенциалов клиентов A; норма/план = 60%; норма/факт = факт/план×100 (продажи месяца к потенциалу).
	out.conversionKbCategoryA = metricFromPlanFact(
		row.conversionKbCategoryAPlanAmount,
		row.conversionKbCategoryAFactAmount,
		KPI_METRIC_NORM_PERCENT.WORKING_KB,
		false,
		null,
		row.conversionKbCategoryAForecastAmount,
	);
	const wkBPlan = row.workingKbCategoryBPlanCount;
	const wkBFact = row.workingKbCategoryBFactCount;
	const wkBForecast =
		forecastCtx != null && wkBPlan > 0
			? Math.min(
					Math.round(
						monthlyForecastByWorkDays(forecastCtx.periodService, wkBFact, forecastCtx.now),
					),
					wkBPlan,
				)
			: undefined;
	out.workingKbCategoryB = metricFromPlanFact(
		wkBPlan,
		wkBFact,
		KPI_METRIC_NORM_PERCENT.WORKING_KB,
		false,
		null,
		wkBForecast,
	);
	// План = сумма потенциалов клиентов B; норма/план = 60%; норма/факт = факт/план×100.
	out.conversionKbCategoryB = metricFromPlanFact(
		row.conversionKbCategoryBPlanAmount,
		row.conversionKbCategoryBFactAmount,
		KPI_METRIC_NORM_PERCENT.WORKING_KB,
		false,
		null,
		row.conversionKbCategoryBForecastAmount,
	);
	const fmPlan = row.fourMonthsPurchasePlanCount;
	const fmFact = row.fourMonthsPurchaseFactCount;
	const fmForecast =
		forecastCtx != null && fmPlan > 0
			? Math.round(
					monthlyForecastByWorkDays(forecastCtx.periodService, fmFact, forecastCtx.now),
				)
			: undefined;
	out.fourMonthPurchasing = metricFromPlanFact(
		fmPlan,
		fmFact,
		KPI_METRIC_NORM_PERCENT.FOUR_MONTH_PURCHASING,
		false,
		null,
		fmForecast,
	);

	// План = сумма потенциалов портфеля; норма/план = 50%; норма/факт = продажи месяца / план × 100.
	out.potentialVsSales = metricFromPlanFact(
		row.potentialSalesCorrespondencePlanAmount,
		row.salesFactAmount,
		KPI_METRIC_NORM_PERCENT.POTENTIAL_SALES,
		false,
	);
	// План = все клиенты портфеля; норма/план = 100%; норма/факт = факт/план×100 (карточки с percent 100).
	out.clientCardFill = metricFromPlanFact(
		row.clientInfoFillPlanCount,
		row.clientInfoFillFactCount,
		KPI_METRIC_NORM_PERCENT.CLIENT_INFO_FILL,
		false,
	);
	// План = все задачи, созданные в месяце; норма/план = 95%; норма/факт = закрытые/созданные×100.
	out.crmTaskHandling = metricFromPlanFact(
		row.crmTaskHandlingPlanCount,
		row.crmTaskHandlingFactCount,
		KPI_METRIC_NORM_PERCENT.CRM_TASKS,
		false,
	);

	const dailyPlan = row.salesDailyPlanAmount;
	const dailyFact = kpiFiniteFact(row.salesFactTodayAmount);
	const dailyNormFact = pctFactOverPlan(dailyPlan, dailyFact);
	out.salesDailyVsPlanDay = (() => {
		const m = new ManagerKpiMetricValuesOutput();
		m.planAmount = dailyPlan > 0 ? dailyPlan : null;
		m.factAmount = dailyFact;
		m.forecastFact = null;
		m.forecastPercent = null;
		m.normPlanPercent = KPI_METRIC_NORM_PERCENT.SALES_DAILY;
		m.normFactPercent = dailyNormFact;
		m.factAbcBreakdown = null;
		m.normMet = normMetHigher(dailyNormFact, KPI_METRIC_NORM_PERCENT.SALES_DAILY);
		return m;
	})();

	const catchUpPlan = row.salesCatchUpTodayPlanAmount;
	const catchUpNormFact = pctFactOverPlan(catchUpPlan, dailyFact);
	out.salesCatchUpVsPlanDay = (() => {
		const m = new ManagerKpiMetricValuesOutput();
		m.planAmount = catchUpPlan > 0 ? catchUpPlan : null;
		m.factAmount = dailyFact;
		m.forecastFact = null;
		m.forecastPercent = null;
		m.normPlanPercent = KPI_METRIC_NORM_PERCENT.SALES_DAILY;
		m.normFactPercent = catchUpNormFact;
		m.factAbcBreakdown = null;
		m.normMet = normMetHigher(catchUpNormFact, KPI_METRIC_NORM_PERCENT.SALES_DAILY);
		return m;
	})();

	return out;
}

export function buildManagerKpiCardStrip(
	row: ManagerSalesPlanSnapshotOutput,
): ManagerKpiCardStripOutput {
	const plan = row.salesPlanAmount ?? 0;
	const fact = kpiFiniteFact(row.salesFactAmount);
	const forecast = kpiFiniteFact(row.salesForecastAmount);

	const monthPlanCompletionPercent = plan > 0 && fact > 0 ? Math.round((fact / plan) * 100) : 0;

	const marginToSalesPercent =
		fact > 0 ? Math.round((kpiFiniteFact(row.markupFactAmount) / fact) * 100) : 0;

	const pdzStart = kpiFiniteFact(row.outstandingReceivablesMonthStartAmount);
	const pdzNow = kpiFiniteFact(row.outstandingReceivablesCurrentAmount);
	let pdzArrowPercent = 50;
	if (pdzStart === 0) {
		pdzArrowPercent = pdzNow === 0 ? 50 : 100;
	} else {
		pdzArrowPercent = Math.round((pdzNow * 100) / (pdzStart * 2));
	}

	const forecastT = forecast;
	const barFactShareOfForecastPercent = forecastT > 0 && fact > 0 ? (fact / forecastT) * 100 : 0;
	const barForecastRemainderPercent = 100 - barFactShareOfForecastPercent;
	const barForecastShareOfPlanPercent = plan > 0 && forecastT > 0 ? (forecastT / plan) * 100 : 0;

	const stmPlan = row.wirksamSalesPlanAmount ?? 0;
	const stmFact = kpiFiniteFact(row.wirksamSalesFactAmount);
	const stmForecast = kpiFiniteFact(row.wirksamSalesForecastAmount);
	const stmMonthPlanCompletionPercent =
		stmPlan > 0 && stmFact > 0 ? Math.round((stmFact / stmPlan) * 100) : 0;
	const stmForecastT = stmForecast;
	const stmBarFactShareOfForecastPercent =
		stmForecastT > 0 && stmFact > 0 ? (stmFact / stmForecastT) * 100 : 0;
	const stmBarForecastRemainderPercent = 100 - stmBarFactShareOfForecastPercent;
	const stmBarForecastShareOfPlanPercent =
		stmPlan > 0 && stmForecastT > 0 ? (stmForecastT / stmPlan) * 100 : 0;

	let percDeg = Math.round((180 * monthPlanCompletionPercent) / 100);
	percDeg = Math.max(0, Math.min(180, percDeg));
	let stmPercDeg = Math.round((180 * stmMonthPlanCompletionPercent) / 100);
	stmPercDeg = Math.max(0, Math.min(180, stmPercDeg));

	const planDay = kpiFiniteFact(row.salesDailyPlanAmount);
	const factToday = kpiFiniteFact(row.salesFactTodayAmount);
	let salesDailyPlanCompletionPercent = 0;
	if (Number.isFinite(planDay) && planDay > 0 && Number.isFinite(factToday) && factToday >= 0) {
		salesDailyPlanCompletionPercent = Math.round((factToday / planDay) * 100);
	}
	const salesDailyPlanBarWidthPercent = Math.max(
		0,
		Math.min(100, salesDailyPlanCompletionPercent),
	);

	const c = new ManagerKpiCardStripOutput();
	c.clientsWithPotential = kpiFiniteFactInt(row.kpiClientsWithPotentialCount);
	c.clientsWithPlan = kpiFiniteFactInt(row.kpiClientsWithPlanCount);
	c.clientsWithOrder = kpiFiniteFactInt(row.kpiClientsWithOrderCount);
	c.managedPotentialSum = kpiFiniteFact(row.managedPotentialSum);
	c.salesMonthlyPlanAmount = plan;
	c.salesMonthlyFactAmount = fact;
	c.salesForecastAmount = forecast;
	c.stmSalesMonthlyPlanAmount = stmPlan;
	c.stmSalesMonthlyFactAmount = stmFact;
	c.stmSalesForecastAmount = stmForecast;
	c.outstandingReceivablesCurrentAmount = pdzNow;
	c.monthPlanCompletionPercent = monthPlanCompletionPercent;
	c.stmMonthPlanCompletionPercent = stmMonthPlanCompletionPercent;
	c.marginToSalesPercent = marginToSalesPercent;
	c.pdzArrowPercent = pdzArrowPercent;
	c.barFactShareOfForecastPercent = barFactShareOfForecastPercent;
	c.barForecastRemainderPercent = barForecastRemainderPercent;
	c.barForecastShareOfPlanPercent = barForecastShareOfPlanPercent;
	c.stmBarFactShareOfForecastPercent = stmBarFactShareOfForecastPercent;
	c.stmBarForecastRemainderPercent = stmBarForecastRemainderPercent;
	c.stmBarForecastShareOfPlanPercent = stmBarForecastShareOfPlanPercent;
	c.gaugeNeedleDegrees = percDeg;
	c.stmGaugeNeedleDegrees = stmPercDeg;
	c.salesDailyPlanCompletionPercent = salesDailyPlanCompletionPercent;
	c.salesDailyPlanBarWidthPercent = salesDailyPlanBarWidthPercent;
	return c;
}

export function attachManagerKpiEnvelope(
	row: ManagerSalesPlanSnapshotOutput,
	forecastCtx: ManagerKpiSnapshotForecastContext,
): void {
	row.kpiBase = buildManagerKpiBase(row);
	row.kpiMetrics = buildManagerKpiMetrics(row, forecastCtx);
	row.kpiCardStrip = buildManagerKpiCardStrip(row);
}
