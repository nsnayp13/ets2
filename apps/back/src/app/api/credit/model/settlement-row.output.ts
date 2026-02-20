import { Field, Float, ObjectType, Int } from '@nestjs/graphql';

/**
 * Строка взаиморасчётов / дебиторской задолженности (все операции по компании из accounts_receivable_view).
 * Поля как в старом siteapi CreditRepository::getCompanyOperations (в т.ч. отсрочка, ПДЗ, ОДЗ, ГДЗ).
 */
@ObjectType()
export class SettlementRowOutput {
	@Field(() => String, { nullable: true, description: 'Контрагент' })
	company_name?: string | null;

	@Field(() => String, { nullable: true, description: 'Договор' })
	dog_name?: string | null;

	@Field(() => String, { nullable: true, description: 'Хоз. операция / Реализация' })
	doc?: string | null;

	@Field(() => Date, { nullable: true, description: 'Дата операции' })
	period?: Date | string | null;

	@Field(() => Int, { nullable: true, description: 'Отсрочка (дней)' })
	debt_payment_term?: number | null;

	@Field(() => Date, { nullable: true, description: 'Срок оплаты' })
	due_date?: Date | string | null;

	@Field(() => Float, { nullable: true, description: 'Остаток на начало' })
	balance_beg?: number | null;

	@Field(() => Float, { nullable: true, description: 'Расход / Сумма реализации' })
	debit?: number | null;

	@Field(() => Float, { nullable: true, description: 'Приход' })
	credit1?: number | null;

	@Field(() => Float, { nullable: true, description: 'Остаток на конец' })
	balance_end?: number | null;

	@Field(() => Float, { nullable: true, description: 'ОДЗ — общая дебиторская задолженность' })
	odz?: number | null;

	@Field(() => Float, { nullable: true, description: 'ПДЗ — просроченная дебиторская задолженность' })
	pdz?: number | null;

	@Field(() => Float, { nullable: true, description: 'ГДЗ — грядущая дебиторская задолженность' })
	gdz?: number | null;

	@Field(() => Int, { nullable: true, description: 'Дней просрочено' })
	days_past_due?: number | null;
}
