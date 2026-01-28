import { InputType, Field, Int, OmitType } from '@nestjs/graphql';
import { AccountFilterInterface, AccountID } from '@ets/service';
import { IsOptional, IsArray, IsNumber, IsBoolean, IsString } from 'class-validator';

/**
 * Account Filter Input - GraphQL Input для фильтрации аккаунтов
 *
 * @description Input модель для фильтрации аккаунтов в GraphQL Query.
 * Имплементирует AccountFilterInterface из lib/service и содержит валидаторы class-validator.
 * Все поля опциональны - можно комбинировать любые фильтры.
 *
 * Соответствует типу в lib/service:
 * - AccountFilterInterface определяет структуру фильтра
 * - Используется в AccountService.filter()
 */
@InputType()
export class AccountFilterInput implements AccountFilterInterface {
	@Field(() => [Int], { nullable: true, description: 'Фильтр по ID аккаунтов' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: AccountID[];

	@Field(() => [Int], { nullable: true, description: 'Фильтр по ID компаний' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	companyIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Фильтр по ID клиентов' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];

	@Field({ nullable: true, description: 'Фильтр по активности' })
	@IsOptional()
	@IsBoolean()
	active?: boolean;

	@Field({ nullable: true, description: 'Фильтр по email (частичное совпадение)' })
	@IsOptional()
	@IsString()
	email?: string;

	@Field({ nullable: true, description: 'Фильтр по email (точное совпадение)' })
	@IsOptional()
	@IsString()
	emailExact?: string;
}

/**
 * Account Filter Input Client Context - GraphQL Input для фильтрации аккаунтов в контексте клиента
 *
 * @description Input модель для фильтрации аккаунтов в GraphQL Query в контексте клиента.
 * Исключает поле clientIds, так как в контексте клиента фильтрация по клиентам не нужна.
 * Создается с помощью OmitType из @nestjs/graphql.
 */
@InputType()
export class AccountFilterInputClientCtx extends OmitType(AccountFilterInput, [
	'clientIds',
	'companyIds',
] as const) {}
