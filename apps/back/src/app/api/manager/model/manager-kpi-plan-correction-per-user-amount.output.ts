import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Рекомендуемый месячный план по сотруднику (режим команды)' })
export class ManagerKpiPlanCorrectionPerUserAmountOutput {
	@Field(() => Int)
	userId!: number;

	@Field(() => Float)
	amount!: number;
}
