import { ItemFilterType, ItemID } from '@ets/service';
import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsArray, IsBoolean } from 'class-validator';

/**
 * Item Filter Input
 *
 * @description GraphQL InputType для фильтрации Item.
 * ВСЕ поля опциональны.
 * Валидаторы для каждого поля.
 * Имплементирует ItemFilterType из lib/service.
 */
@InputType()
export class ItemFilterInput implements ItemFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by Item IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: ItemID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by Client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field({
		nullable: true,
		description: 'Filter by items in order (false: order is null, true: order is not null)',
	})
	@IsOptional()
	@IsBoolean()
	isInOrder?: boolean;
}
