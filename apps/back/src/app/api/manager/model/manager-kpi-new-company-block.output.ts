import { Field, ObjectType } from '@nestjs/graphql';
import { ManagerKpiAggregatedReportOutput } from './manager-kpi-aggregated-report.output';
import { ManagerKpiMonthlySalesPointOutput } from './manager-kpi-monthly-sales-point.output';
import { ManagerKpiYearlySalesPlanOutput } from './manager-kpi-yearly-sales-plan.output';

@ObjectType({ description: 'Компания: год / текущий месяц KPI / помесячные продажи YTD' })
export class ManagerKpiNewCompanyBlockOutput {
	@Field(() => ManagerKpiYearlySalesPlanOutput)
	yearly!: ManagerKpiYearlySalesPlanOutput;

	@Field(() => ManagerKpiYearlySalesPlanOutput, {
		description:
			'Годовой план/факт/прогноз по ТМ (Wirksam): план как доля от общего годового плана компании, факт YTD по бренду Wirksam',
	})
	yearlyWirksam!: ManagerKpiYearlySalesPlanOutput;

	@Field(() => ManagerKpiAggregatedReportOutput, {
		description: 'Агрегат KPI по менеджерам отчёта за текущий месяц',
	})
	currentMonth!: ManagerKpiAggregatedReportOutput;

	@Field(() => [ManagerKpiMonthlySalesPointOutput], {
		description:
			'Продажи по месяцам с начала года (все реализации компании, как годовой факт в PlanReport)',
	})
	monthly!: ManagerKpiMonthlySalesPointOutput[];
}
