import { CallFilterType, CallID } from '@ets/service';
import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import {
	IsNumber,
	IsOptional,
	IsArray,
	IsDate,
	IsString,
	IsBoolean,
	ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserFilterInput } from '../../users/model/user-filter.input';

/**
 * Call Filter Input
 *
 * @description GraphQL InputType для фильтрации Call.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует CallFilterType из lib/service.
 */
@InputType()
export class CallFilterInput implements CallFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by Call IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: CallID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by User IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	userIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field(() => [Date], { nullable: true, description: 'Filter by dateCreate period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	period?: [Date, Date];

	@Field(() => Int, { nullable: true, description: 'Filter by minimum duration in seconds' })
	@IsOptional()
	@IsNumber()
	durationMin?: number;

	@Field(() => Int, { nullable: true, description: 'Minimum call duration in seconds' })
	@IsOptional()
	@IsNumber()
	minDuration?: number;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Filter by calls without client (clientId is null)',
	})
	@IsOptional()
	clientIdNull?: boolean;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Filter by calls with linked client (client is not null)',
	})
	@IsOptional()
	@IsBoolean()
	clientRequired?: boolean;

	@Field(() => Int, { nullable: true, description: 'Limit number of results' })
	@IsOptional()
	@IsNumber()
	limit?: number;

	@Field(() => String, {
		nullable: true,
		description: 'Filter by phone number (exact or normalized match)',
	})
	@IsOptional()
	@IsString()
	phoneNumber?: string;

	@Field(() => UserFilterInput, {
		nullable: true,
		description: 'Filter by users (resolved to userIds before query)',
	})
	@IsOptional()
	@ValidateNested()
	@Type(() => UserFilterInput)
	user?: UserFilterInput;
}

/**
 * Call Filter Input Client Context
 *
 * @description Контекстная версия фильтра для ResolveField клиента.
 * Исключает поле clientIds, так как клиент известен из @Parent().
 */
@InputType()
export class CallFilterInputClientCtx extends OmitType(CallFilterInput, ['clientIds'] as const) {}
