import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { IsArray, IsBoolean, IsOptional, IsDate, IsNumber, IsString, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { RealizationFilterType } from '@ets/service';
import { Period } from '@ets/types/ts';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Realization Filter Input
 *
 * @description GraphQL InputType для фильтрации Realization.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует RealizationFilterType из lib/service.
 */
@InputType()
export class RealizationFilterInput implements RealizationFilterType {
	@Field(() => Int, { nullable: true, description: 'Filter by Realization ID' })
	@IsOptional()
	@IsNumber()
	id?: number;

	@Field(() => [Date], { nullable: true, description: 'Filter by period [from, to]' })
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

	@Field(() => Boolean, { nullable: true, description: 'Filter only work days' })
	@IsOptional()
	@IsBoolean()
	onlyWorkDays?: boolean;

	@Field({ nullable: true, description: 'Filter by document name' })
	@IsOptional()
	@IsString()
	docName?: string;

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Contractor IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	contractorIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Department IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Author IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	authorIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Section IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	sectionIds?: number[];

	@Field(() => [BigIntScalar], { nullable: true, description: 'Filter by Product IDs' })
	@IsOptional()
	@IsArray()
	productIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Brand IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	brandIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Group IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	groupIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Exclude Contractor IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	excludeContractorIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Exclude Company IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	excludeCompanyIds?: number[];
}

/**
 * Realization Filter Input Client Context
 *
 * @description Контекстная версия фильтра для ResolveField клиента.
 * Исключает поле clientIds, так как клиент известен из @Parent().
 */
@InputType()
export class RealizationFilterInputClientCtx extends OmitType(RealizationFilterInput, [
	'clientIds',
] as const) {}
