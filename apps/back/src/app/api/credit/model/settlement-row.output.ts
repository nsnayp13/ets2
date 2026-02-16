import { Field, Float, ObjectType, Int } from '@nestjs/graphql';

/**
 * Строка взаиморасчётов (все операции по компании из accounts_receivable_view).
 * Поля как в старом siteapi CreditRepository::getCompanyOperations.
 */
@ObjectType()
export class SettlementRowOutput {
	@Field(() => String, { nullable: true, description: 'Контрагент' })
	company_name?: string | null;

	@Field(() => String, { nullable: true, description: 'Договор' })
	dog_name?: string | null;

	@Field(() => String, { nullable: true, description: 'Хоз. операция' })
	doc?: string | null;

	@Field(() => Date, { nullable: true, description: 'Дата операции' })
	period?: Date | string | null;

	@Field(() => Float, { nullable: true, description: 'Остаток на начало' })
	balance_beg?: number | null;

	@Field(() => Float, { nullable: true, description: 'Расход' })
	debit?: number | null;

	@Field(() => Float, { nullable: true, description: 'Приход' })
	credit1?: number | null;

	@Field(() => Float, { nullable: true, description: 'Остаток на конец' })
	balance_end?: number | null;
}
