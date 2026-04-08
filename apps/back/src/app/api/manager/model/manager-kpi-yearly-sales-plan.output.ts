import { Field, Float, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'Годовые продажи: план (сумма месячных), факт YTD, прогноз на конец года по рабочим дням' })
export class ManagerKpiYearlySalesPlanOutput {
	@Field(() => Float, {
		nullable: true,
		description: 'Сумма месячных планов за год; null если 0 / нет плана',
	})
	planAmount!: number | null;

	@Field(() => Float)
	factAmount!: number;

	@Field(() => Float)
	forecastAmount!: number;

	@Field(() => Float, { nullable: true })
	executionPercent!: number | null;

	@Field(() => Float, { 
		nullable: true,
		description: 'Прогноз к году относительно плана, %',
	})
	forecastPercent!: number | null;
}
