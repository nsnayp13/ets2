import { mergeAbcBreakdownStrings } from './abc-breakdown-merge';
import {
	aggregateManagerKpiReport,
	mergeStandardKpiMetricRows,
	pseudoUserIdForKpiSection,
} from './aggregate-manager-kpi-snapshots';
import { KPI_TABLE_NORM } from './kpi-table-norm';
import type {
	ManagerKpiBaseLike,
	ManagerKpiMetricsLike,
	ManagerKpiMetricValuesLike,
} from './manager-kpi-gql-shapes';

function metricRow(
	plan: number | null,
	fact: number,
	overrides?: Partial<ManagerKpiMetricValuesLike>,
): ManagerKpiMetricValuesLike {
	return {
		__typename: 'ManagerKpiMetricValuesOutput',
		planAmount: plan,
		factAmount: fact,
		normPlanPercent: KPI_TABLE_NORM.executionPercent,
		normFactPercent: null,
		normMet: null,
		factAbcBreakdown: null,
		forecastFact: null,
		forecastPercent: null,
		...overrides,
	};
}

/** Одна и та же строка во всех слотах, кроме тех, что задаются отдельно. */
function uniformKpiMetrics(
	_template: ManagerKpiMetricValuesLike,
	overrides: Partial<ManagerKpiMetricsLike> = {},
): ManagerKpiMetricsLike {
	const r = _template;
	return {
		__typename: 'ManagerKpiMetricsOutput',
		salesMonthly: r,
		markupMonthly: r,
		receivablesVsSales: r,
		stmSalesMonthly: r,
		callsCurrentBase: r,
		callsNewClients: r,
		callQuality: r,
		meetingsYearToDate: r,
		meetingsCurrentMonthAbc: r,
		portfolioClientsWithoutMeetings: r,
		salesNewClients: r,
		workingKbCategoryA: r,
		conversionKbCategoryA: r,
		workingKbCategoryB: r,
		conversionKbCategoryB: r,
		fourMonthPurchasing: r,
		potentialVsSales: r,
		clientCardFill: r,
		crmTaskHandling: r,
		salesDailyVsPlanDay: r,
		salesCatchUpVsPlanDay: r,
		...overrides,
	};
}

function base(over: Partial<ManagerKpiBaseLike> = {}): ManagerKpiBaseLike {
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
		...over,
	};
}

describe('manager-kpi-aggregate', () => {
	it('mergeAbcBreakdownStrings суммирует ведра', () => {
		const s = mergeAbcBreakdownStrings(['A - 2; B - 1', 'A - 1']);
		expect(s).toContain('A');
		expect(s).toContain('3');
		expect(s).toContain('B');
		expect(s).toContain('1');
	});

	it('mergeStandardKpiMetricRows: норма/факт = round(Σфакт/Σплан×100)', () => {
		const merged = mergeStandardKpiMetricRows(
			[metricRow(100, 40), metricRow(100, 60)],
			false,
		);
		expect(merged.planAmount).toBe(200);
		expect(merged.factAmount).toBe(100);
		expect(merged.normFactPercent).toBe(50);
		expect(merged.normMet).toBe(false);
	});

	it('aggregateManagerKpiReport: receivablesVsSales через ΣПДЗ/Σплан', () => {
		const pdzRow = metricRow(50_000, 0);
		const report = aggregateManagerKpiReport([
			{
				kpiBase: base({ receivablesCurrentAmount: 1000, managedClientCount: 1 }),
				kpiMetrics: uniformKpiMetrics(pdzRow),
			},
			{
				kpiBase: base({ receivablesCurrentAmount: 2000, managedClientCount: 1 }),
				kpiMetrics: uniformKpiMetrics(pdzRow),
			},
		]);
		const r = report.kpiMetrics.receivablesVsSales;
		expect(r.planAmount).toBe(100_000);
		expect(r.factAmount).toBe(3000);
		expect(r.normFactPercent).toBe(3);
		expect(r.normPlanPercent).toBe(KPI_TABLE_NORM.pdzNormPlanTargetPercent);
	});

	it('aggregateManagerKpiReport: portfolioClientsWithoutMeetings — охват по портфелю', () => {
		const z = metricRow(0, 0, {
			normPlanPercent: KPI_TABLE_NORM.portfolioWithoutMeetingsMaxPercent,
		});
		const report = aggregateManagerKpiReport([
			{
				kpiBase: base({
					managedClientCount: 10,
					portfolioClientsWithoutMeetingsYearToDateCount: 3,
				}),
				kpiMetrics: uniformKpiMetrics(z),
			},
			{
				kpiBase: base({
					managedClientCount: 10,
					portfolioClientsWithoutMeetingsYearToDateCount: 1,
				}),
				kpiMetrics: uniformKpiMetrics(z),
			},
		]);
		const p = report.kpiMetrics.portfolioClientsWithoutMeetings;
		expect(p.planAmount).toBe(0);
		expect(p.factAmount).toBe(4);
		expect(p.normFactPercent).toBe(80);
	});

	it('pseudoUserIdForKpiSection', () => {
		expect(pseudoUserIdForKpiSection(5)).toBe(-5);
		expect(pseudoUserIdForKpiSection(-7)).toBe(-7);
	});

	it('aggregateManagerKpiReport: сумма salesMonthly по базе', () => {
		const row = metricRow(1000, 400);
		const report = aggregateManagerKpiReport([
			{
				kpiBase: base({ salesMonthlyPlanAmount: 100, salesMonthlyFactAmount: 40 }),
				kpiMetrics: uniformKpiMetrics(row),
			},
			{
				kpiBase: base({ salesMonthlyPlanAmount: 200, salesMonthlyFactAmount: 50 }),
				kpiMetrics: uniformKpiMetrics(row),
			},
		]);
		expect(report.kpiBase.salesMonthlyPlanAmount).toBe(300);
		expect(report.kpiBase.salesMonthlyFactAmount).toBe(90);
		expect(report.kpiMetrics.salesMonthly.planAmount).toBe(2000);
		expect(report.kpiMetrics.salesMonthly.factAmount).toBe(800);
	});

	it('пустой список — ошибка', () => {
		expect(() => aggregateManagerKpiReport([])).toThrow('empty snaps');
	});
});
