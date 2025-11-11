import { HitFilterType, HitID } from '@ets/service';
import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsDate, IsBoolean } from 'class-validator';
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

	@Field(() => Boolean, {
		nullable: true,
		description: 'Filter by manager: true = user is not null, false = user is null',
	})
	@IsOptional()
	@IsBoolean()
	isManager?: boolean;

	@Field(() => Int, {
		nullable: true,
		description:
			'Anchor hit ID. When provided, backend returns all hits of the same account for the anchor day (00:00-23:59).',
	})
	@IsOptional()
	@IsNumber()
	anchorHitId?: HitID;
}

/**
 * Hit Filter Input Client Context
 *
 * @description Контекстная версия фильтра для ResolveField клиента.
 * Исключает поле clientIds, так как клиент известен из @Parent().
 */
@InputType()
export class HitFilterInputClientCtx extends OmitType(HitFilterInput, ['clientIds'] as const) {}
