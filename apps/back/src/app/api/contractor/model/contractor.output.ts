import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Contractor Output - GraphQL модель контрагента
 *
 * @description Output модель для GraphQL API. Содержит только простые данные (ID и скалярные поля).
 * Связи (type, clientContractors, realizations, accounts) не включаются в Output модель.
 * Они разрешаются через ResolveField методы в резолвере, которые используют DataLoader для батчинга.
 *
 * Архитектурные принципы:
 * - Output модель содержит только простые данные без связей
 * - Все связи представлены как ID для последующего разрешения через ResolveField
 * - Использует GraphQL декораторы (@ObjectType, @Field)
 * - Маппится из Entity через соответствующий Mapper
 */
@ObjectType()
export class ContractorOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	title?: string;

	@Field({ nullable: true })
	inn?: string;

	@Field({ nullable: true })
	kpp?: string;

	@Field({ nullable: true })
	code1c?: string;

	@Field({ nullable: true })
	uid1c?: string | null;

	@Field({ nullable: true })
	firstName?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	fullName?: string;

	@Field(() => Int)
	typeId: number;
}
