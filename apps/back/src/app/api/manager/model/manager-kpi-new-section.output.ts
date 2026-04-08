import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserOutput } from '../../users/model/user.output';
import { ManagerKpiAggregatedReportOutput } from './manager-kpi-aggregated-report.output';
import { ManagerKpiMonthlySalesPointOutput } from './manager-kpi-monthly-sales-point.output';
import { ManagerKpiNewSectionUserOutput } from './manager-kpi-new-section-user.output';
import { ManagerKpiYearlySalesPlanOutput } from './manager-kpi-yearly-sales-plan.output';

@ObjectType()
export class ManagerKpiNewSectionOutput {
	@Field(() => Int)
	sectionId!: number;

	@Field()
	sectionTitle!: string;

	@Field(() => UserOutput, { nullable: true })
	headUser?: UserOutput | null;

	@Field(() => ManagerKpiYearlySalesPlanOutput)
	yearly!: ManagerKpiYearlySalesPlanOutput;

	@Field(() => ManagerKpiAggregatedReportOutput, {
		description: 'Агрегация KPI команды секции за текущий месяц',
	})
	currentMonth!: ManagerKpiAggregatedReportOutput;

	@Field(() => [ManagerKpiMonthlySalesPointOutput], {
		description:
			'Продажи по месяцам YTD; авторы — те же, что в годовом факте секции (группа плана дивизиона)',
	})
	monthly!: ManagerKpiMonthlySalesPointOutput[];

	@Field(() => [ManagerKpiNewSectionUserOutput])
	users!: ManagerKpiNewSectionUserOutput[];
}
