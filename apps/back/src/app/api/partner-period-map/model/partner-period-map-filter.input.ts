import { Field, Int, InputType } from '@nestjs/graphql';
import { PartnerPeriodMapFilterType } from '@ets/service';
import { IsInt, IsOptional, IsArray } from 'class-validator';

@InputType()
export class PartnerPeriodMapFilterInput implements PartnerPeriodMapFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	ids?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	periodTypeId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	fromId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	toId?: number;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	fromIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	toIds?: number[];
}
