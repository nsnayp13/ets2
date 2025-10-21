import { InputType, Field, Int } from '@nestjs/graphql';
import { IsArray, IsBoolean, IsOptional, IsEnum, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { RealizationSummaryFilterType } from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@InputType()
export class RealizationSummaryFilterInput implements RealizationSummaryFilterType {
	@Field(() => [GroupBy], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsEnum(GroupBy, { each: true })
	groupBy?: GroupBy[];

	@Field(() => [Date], { nullable: true })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => [BigIntScalar], { nullable: true })
	@IsOptional()
	@IsArray()
	productIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	brandIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	groupIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	sectionIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	authorIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	clientIds?: number[];

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	onlyWorkDays?: boolean;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	excludeContractorIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	excludeCompanyIds?: number[];
}
