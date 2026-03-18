import { InputType, Field } from '@nestjs/graphql';
import { IsOptional, IsArray, IsDate, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { Period } from '@ets/types/ts';

@InputType()
export class ClientOzonSummaryFilterInput {
	@Field(() => [Date], {
		nullable: true,
		description: 'Период [от, до] для расчёта начислений/списаний за период',
	})
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => Period, {
		nullable: true,
		description: 'Период по enum (THIS_MONTH, PREV_WEEK и т.д.)',
	})
	@IsOptional()
	@IsEnum(Period)
	periodType?: Period;
}
