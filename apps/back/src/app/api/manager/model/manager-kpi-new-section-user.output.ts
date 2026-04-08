import { Field, ObjectType } from '@nestjs/graphql';
import { UserOutput } from '../../users/model/user.output';
import { ManagerKpiAggregatedReportOutput } from './manager-kpi-aggregated-report.output';

@ObjectType()
export class ManagerKpiNewSectionUserOutput {
	@Field(() => UserOutput)
	user!: UserOutput;

	@Field(() => ManagerKpiAggregatedReportOutput, {
		description: 'KPI менеджера за текущий месяц (без полного снимка)',
	})
	currentMonth!: ManagerKpiAggregatedReportOutput;
}
