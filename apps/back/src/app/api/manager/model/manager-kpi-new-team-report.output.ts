import { Field, ObjectType } from '@nestjs/graphql';
import { ManagerKpiNewCompanyBlockOutput } from './manager-kpi-new-company-block.output';
import { ManagerKpiNewSectionOutput } from './manager-kpi-new-section.output';
import { ManagerKpiReportWorkDaysOutput } from './manager-kpi-report-work-days.output';

@ObjectType()
export class ManagerKpiNewTeamReportOutput {
	@Field(() => ManagerKpiReportWorkDaysOutput, {
		description: 'Рабочие дни месяца и года на дату отчёта (прошло / осталось)',
	})
	reportWorkDays!: ManagerKpiReportWorkDaysOutput;

	@Field(() => ManagerKpiNewCompanyBlockOutput)
	company!: ManagerKpiNewCompanyBlockOutput;

	@Field(() => [ManagerKpiNewSectionOutput])
	sections!: ManagerKpiNewSectionOutput[];
}
