import { OrderFilterType, OrderID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray } from 'class-validator';

/**
 * Order Filter Input
 *
 * @description GraphQL InputType для фильтрации Order.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует OrderFilterType из lib/service.
 */
@InputType()
export class OrderFilterInput implements OrderFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by Order IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: OrderID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Account IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	accountIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Company IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	companyIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];
}
