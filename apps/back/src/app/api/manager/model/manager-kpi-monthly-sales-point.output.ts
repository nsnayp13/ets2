import { Field, Float, ObjectType } from '@nestjs/graphql';

/** Одна точка ряда продаж по месяцам (YTD, для графика). */
@ObjectType()
export class ManagerKpiMonthlySalesPointOutput {
	@Field({ description: 'Первое число месяца в формате ISO date (YYYY-MM-DD)' })
	month!: string;

	@Field(() => Float)
	sum!: number;
}
