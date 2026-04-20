import { OrderFilterType, OrderID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import {
	IsNumber,
	IsOptional,
	IsArray,
	IsDate,
	IsString,
	IsInt,
	Max,
	Min,
} from 'class-validator';
import { Type } from 'class-transformer';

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

	@Field(() => Date, {
		nullable: true,
		description: 'Нижняя граница по dateCreate заказа (inclusive), границы задаёт клиент',
	})
	@IsOptional()
	@Type(() => Date)
	@IsDate()
	dateFrom?: Date;

	@Field(() => Date, {
		nullable: true,
		description: 'Верхняя граница по dateCreate заказа (inclusive)',
	})
	@IsOptional()
	@Type(() => Date)
	@IsDate()
	dateTo?: Date;

	@Field(() => String, {
		nullable: true,
		description: 'Подстрока по company.name клиента (ILIKE)',
	})
	@IsOptional()
	@IsString()
	clientSearch?: string;

	@Field(() => Int, {
		nullable: true,
		description: 'Лимит строк списка; для корневого query orders см. дефолт на резолвере',
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(10000)
	limit?: number;
}
