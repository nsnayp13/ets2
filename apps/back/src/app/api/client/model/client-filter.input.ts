import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { ClientFilterType, ClientID } from '@ets/service';
import { IsOptional, IsArray, IsNumber, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class ClientFilterInput implements ClientFilterType {
	@Field(() => [Int], { nullable: true, description: 'Filter by client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: ClientID[];

	@Field(() => [Int], { nullable: true, description: 'Filter by company IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	companyIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by department IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by responsible user IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	responsibleIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by account IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	accountIds?: number[];

	@Field(() => [Date], { nullable: true, description: 'Filter by createdAt period [from, to]' })
	@IsOptional()
	@IsArray()
	@Type(() => Date)
	@IsDate({ each: true })
	createdAt?: [Date, Date];

	@Field(() => [Int], {
		nullable: true,
		description: 'Filter by infoFillPercent range [from, to]',
	})
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	infoFillPercent?: [number, number];
}

/**
 * Client Filter Input Company Context - GraphQL Input для фильтрации клиентов в контексте компании
 *
 * @description Input модель для фильтрации клиентов в GraphQL ResolveField в контексте компании.
 * Исключает поле companyIds, так как в контексте компании фильтрация по компаниям не нужна (известно из parent).
 * Создается с помощью OmitType из @nestjs/graphql.
 *
 * Соответствует архитектурному принципу контекстных фильтров:
 * - Упрощает API GraphQL
 * - Предотвращает противоречивые данные
 * - DataLoader восстанавливает companyIds из ключей
 */
@InputType()
export class ClientFilterInputCompanyCtx extends OmitType(ClientFilterInput, [
	'companyIds',
] as const) {}
