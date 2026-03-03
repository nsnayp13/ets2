import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { IsArray, IsBoolean, IsOptional, IsEnum, IsDate, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { RealizationSummaryFilterType } from '@ets/service';
import { GroupBy, Period } from '@ets/types/ts';
import { BigIntScalar } from '../../../scalars/bigint.scalar';
import { UserFilterInput } from '../../users/model/user-filter.input';
import { ClientFilterInput } from '../../client/model/client-filter.input';

@InputType()
export class RealizationSummaryFilterInput implements RealizationSummaryFilterType {
	@Field(() => [GroupBy], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsEnum(GroupBy, { each: true })
	groupBy?: GroupBy[];

	@Field(() => [Date], { nullable: true, description: 'Период явными датами [от, до]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => Period, {
		nullable: true,
		description: 'Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period',
	})
	@IsOptional()
	@IsEnum(Period)
	periodType?: Period;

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

	@Field(() => Int, { nullable: true, description: 'Минимальная сумма по группе (HAVING sum >= minSum)' })
	@IsOptional()
	minSum?: number;

	@Field(() => Int, { nullable: true, description: 'Максимальная сумма по группе (HAVING sum <= maxSum)' })
	@IsOptional()
	maxSum?: number;

	@Field(() => UserFilterInput, { nullable: true, description: 'Filter by authors (resolved to authorIds before query)' })
	@IsOptional()
	@ValidateNested()
	@Type(() => UserFilterInput)
	user?: UserFilterInput;

	@Field(() => ClientFilterInput, { nullable: true, description: 'Filter by clients (resolved to clientIds before query)' })
	@IsOptional()
	@ValidateNested()
	@Type(() => ClientFilterInput)
	client?: ClientFilterInput;
}

/**
 * Realization Summary Filter Input Client Context
 *
 * @description Контекстная версия фильтра для ResolveField клиента.
 * Исключает поле clientIds, так как клиент известен из @Parent().
 */
@InputType()
export class RealizationSummaryFilterInputClientCtx extends OmitType(
	RealizationSummaryFilterInput,
	['clientIds', 'client'] as const,
) {}
