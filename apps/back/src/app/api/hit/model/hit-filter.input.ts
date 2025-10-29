import { HitFilterType, HitID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Hit Filter Input
 *
 * @description GraphQL InputType для фильтрации Hit.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует HitFilterType из lib/service.
 */
@InputType()
export class HitFilterInput implements HitFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by Hit IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: HitID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Account IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	accountIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => [BigIntScalar], { nullable: true, description: 'Filter by Product IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	productIds?: number[];

	@Field(() => [Date], { nullable: true, description: 'Filter by dateCreate period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];
}
