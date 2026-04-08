import { Field, ObjectType } from '@nestjs/graphql';
import { ManagerKpiWorkDaysCountOutput } from './manager-kpi-work-days-count.output';

@ObjectType()
export class ManagerKpiReportWorkDaysOutput {
	@Field(() => ManagerKpiWorkDaysCountOutput)
	month!: ManagerKpiWorkDaysCountOutput;

	@Field(() => ManagerKpiWorkDaysCountOutput)
	year!: ManagerKpiWorkDaysCountOutput;
}
