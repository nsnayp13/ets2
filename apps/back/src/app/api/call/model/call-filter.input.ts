import { CallFilterType, CallID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray } from 'class-validator';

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
}
