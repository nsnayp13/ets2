import type { ManagerKpiAggregatedReport, ManagerKpiMetricValuesLike } from '@ets/service';
import { ManagerKpiAggregatedReportOutput } from './model/manager-kpi-aggregated-report.output';
import { ManagerKpiBaseOutput } from './model/manager-kpi-base.output';
import { ManagerKpiMetricValuesOutput } from './model/manager-kpi-metric-values.output';
import { ManagerKpiMetricsOutput } from './model/manager-kpi-metrics.output';
import type { ManagerSalesPlanSnapshotOutput } from './model/manager-sales-plan-snapshot.output';

export function snapshotHasPositiveMonthlySalesPlan(
	row: ManagerSalesPlanSnapshotOutput,
): boolean {
	const p = row.kpiBase?.salesMonthlyPlanAmount;
	return p != null && Number.isFinite(Number(p)) && Number(p) > 0;
}

function metricValuesToOutput(m: ManagerKpiMetricValuesLike): ManagerKpiMetricValuesOutput {
	return Object.assign(new ManagerKpiMetricValuesOutput(), m);
}

export function managerKpiAggregatedReportToOutput(
	agg: ManagerKpiAggregatedReport,
): ManagerKpiAggregatedReportOutput {
	const out = new ManagerKpiAggregatedReportOutput();
	out.kpiBase = Object.assign(new ManagerKpiBaseOutput(), agg.kpiBase);
	const m = agg.kpiMetrics;
	const km = new ManagerKpiMetricsOutput();
	km.salesMonthly = metricValuesToOutput(m.salesMonthly);
	km.markupMonthly = metricValuesToOutput(m.markupMonthly);
	km.receivablesVsSales = metricValuesToOutput(m.receivablesVsSales);
	km.stmSalesMonthly = metricValuesToOutput(m.stmSalesMonthly);
	km.callsCurrentBase = metricValuesToOutput(m.callsCurrentBase);
	km.callsNewClients = metricValuesToOutput(m.callsNewClients);
	km.callQuality = metricValuesToOutput(m.callQuality);
	km.meetingsYearToDate = metricValuesToOutput(m.meetingsYearToDate);
	km.meetingsCurrentMonthAbc = metricValuesToOutput(m.meetingsCurrentMonthAbc);
	km.portfolioClientsWithoutMeetings = metricValuesToOutput(m.portfolioClientsWithoutMeetings);
	km.salesNewClients = metricValuesToOutput(m.salesNewClients);
	km.workingKbCategoryA = metricValuesToOutput(m.workingKbCategoryA);
	km.conversionKbCategoryA = metricValuesToOutput(m.conversionKbCategoryA);
	km.workingKbCategoryB = metricValuesToOutput(m.workingKbCategoryB);
	km.conversionKbCategoryB = metricValuesToOutput(m.conversionKbCategoryB);
	km.fourMonthPurchasing = metricValuesToOutput(m.fourMonthPurchasing);
	km.potentialVsSales = metricValuesToOutput(m.potentialVsSales);
	km.clientCardFill = metricValuesToOutput(m.clientCardFill);
	km.crmTaskHandling = metricValuesToOutput(m.crmTaskHandling);
	km.salesDailyVsPlanDay = metricValuesToOutput(m.salesDailyVsPlanDay);
	km.salesCatchUpVsPlanDay = metricValuesToOutput(m.salesCatchUpVsPlanDay);
	out.kpiMetrics = km;
	return out;
}
