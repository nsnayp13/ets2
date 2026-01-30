import { InputType, Field, Int } from '@nestjs/graphql';
import { IsOptional, IsString, IsBoolean, IsNumber } from 'class-validator';

/**
 * Contractor Search Filter Input - GraphQL Input для поиска контрагентов
 *
 * @description Input модель для поиска контрагентов в БД и/или через dadata API.
 * При указании accountId возвращаются только контрагенты, входящие в состав клиента этого аккаунта.
 */
@InputType()
export class ContractorSearchFilterInput {
	@Field({ nullable: true, description: 'Поисковый запрос (ИНН или название)' })
	@IsOptional()
	@IsString()
	searchQuery?: string;

	@Field(() => Int, {
		nullable: true,
		description: 'ID аккаунта: возвращать только контрагентов клиента этого аккаунта',
	})
	@IsOptional()
	@IsNumber()
	accountId?: number;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Использовать поиск через dadata API если ничего не найдено в БД',
		defaultValue: false,
	})
	@IsOptional()
	@IsBoolean()
	dadata?: boolean;

	@Field(() => Int, {
		nullable: true,
		description: 'Лимит количества результатов',
	})
	@IsOptional()
	@IsNumber()
	limit?: number;
}
