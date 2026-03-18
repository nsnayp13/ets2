import { InputType, Field } from '@nestjs/graphql';
import { IsOptional, IsArray, IsDate, IsBoolean, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { Period } from '@ets/types/ts';

@InputType()
export class ClientLoyaltySummaryFilterInput {
	@Field(() => [Date], {
		nullable: true,
		description: 'Период явными датами [от, до] для расчёта начислений/списаний за период',
	})
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => Period, {
		nullable: true,
		description:
			'Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period',
	})
	@IsOptional()
	@IsEnum(Period)
	periodType?: Period;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Только при включённой лояльности у компании (LoyaltyEntity.enabled)',
	})
	@IsOptional()
	@IsBoolean()
	loyaltyEnabled?: boolean;
}
