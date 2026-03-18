import { ObjectType, Field, Int } from '@nestjs/graphql';
import { ContractorTypeOutput } from './contractor-type.output';
import { StatusDebtOutput } from './status-debt.output';

/**
 * Краткая информация о клиенте, с которым связан контрагент (для поиска контрагентов).
 * Пустой массив у контрагентов из dadata (не в БД).
 */
@ObjectType('ContractorLinkedClientOutput')
export class ContractorLinkedClientOutput {
	@Field(() => Int, { description: 'ID клиента' })
	id!: number;

	@Field({ nullable: true, description: 'Название компании клиента' })
	companyName?: string | null;
}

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
 * - id может быть null для контрагентов из внешних источников (dadata)
 */
@ObjectType()
export class ContractorOutput {
	@Field(() => Int, { nullable: true })
	id?: number | null;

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

	@Field({ nullable: true, description: 'Адрес (из dadata или БД)' })
	address?: string;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field(() => ContractorTypeOutput, { nullable: true })
	type?: ContractorTypeOutput;

	/** Связи контрагента с клиентами (только для контрагентов из БД; у dadata — пусто) */
	@Field(() => [ContractorLinkedClientOutput], { nullable: true })
	linkedClients?: ContractorLinkedClientOutput[] | null;

	@Field(() => Int, {
		nullable: true,
		description: 'ID статуса долга (для ResolveField statusDebt)',
	})
	statusDebtId?: number | null;

	/** Статус долга (cstmr.status_debt), разрешается через ResolveField */
	@Field(() => StatusDebtOutput, { nullable: true })
	statusDebt?: StatusDebtOutput | null;
}
