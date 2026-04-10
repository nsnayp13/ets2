import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { ManagerKpiPlanCorrectionPerUserAmountOutput } from './manager-kpi-plan-correction-per-user-amount.output';

@ObjectType({ description: 'Строка месяца: траектория, факт, утверждённый и рекомендуемый план' })
export class ManagerKpiPlanCorrectionMonthRowOutput {
	@Field(() => Int)
	monthIndex0!: number;

	@Field({ description: 'Ключ месяца вида YYYY-MM' })
	monthKey!: string;

	@Field({
		description:
			'Прошедшие и текущий месяц отчёта (план зафиксирован); только после текущего — зона перераспределённых рекомендаций',
	})
	isFixed!: boolean;

	@Field(() => Int)
	workDaysInMonth!: number;

	@Field(() => Float)
	approvedMonthlyPlan!: number;

	@Field(() => Float)
	factSales!: number;

	@Field(() => Float)
	monthlyTrajectoryTarget!: number;

	@Field(() => Float)
	cumulativeTrajectoryTarget!: number;

	@Field(() => Float)
	cumulativeFactSales!: number;

	@Field(() => Float, {
		nullable: true,
		description: 'Только для прошедших и текущего месяца; для будущих — null',
	})
	cumulativeGapVsTrajectory?: number | null;

	@Field(() => Float)
	recommendedMonthlyPlan!: number;

	@Field(() => Float)
	recommendedDailyPlan!: number;

	@Field(() => [ManagerKpiPlanCorrectionPerUserAmountOutput], {
		nullable: true,
		description: 'Только для mode=TEAM; для сотрудника — null',
	})
	perUserRecommendedMonthlyPlan?: ManagerKpiPlanCorrectionPerUserAmountOutput[] | null;
}
