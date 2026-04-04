import { Field, ObjectType } from '@nestjs/graphql';
import { ManagerKpiMetricValuesOutput } from './manager-kpi-metric-values.output';

/** KPI-таблица: готовые план/факт/нормы по ключам (без привязки к секциям UI). */
@ObjectType({ description: 'Набор KPI-метрик для таблицы план-факт' })
export class ManagerKpiMetricsOutput {
	@Field(() => ManagerKpiMetricValuesOutput) salesMonthly!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) markupMonthly!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) receivablesVsSales!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) stmSalesMonthly!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput) callsCurrentBase!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) callsNewClients!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) callQuality!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput) meetingsYearToDate!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput)
	meetingsCurrentMonthAbc!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput)
	portfolioClientsWithoutMeetings!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput) salesNewClients!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) workingKbCategoryA!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) conversionKbCategoryA!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) workingKbCategoryB!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) conversionKbCategoryB!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) fourMonthPurchasing!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput) potentialVsSales!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) clientCardFill!: ManagerKpiMetricValuesOutput;
	@Field(() => ManagerKpiMetricValuesOutput) crmTaskHandling!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput)
	salesDailyVsPlanDay!: ManagerKpiMetricValuesOutput;

	@Field(() => ManagerKpiMetricValuesOutput)
	salesCatchUpVsPlanDay!: ManagerKpiMetricValuesOutput;
}
