import { Field, ObjectType } from '@nestjs/graphql';
import { SettlementRowOutput } from './settlement-row.output';

@ObjectType()
export class GetCreditOutput {
	@Field(() => [SettlementRowOutput], {
		description: 'Все операции (взаиморасчёты) по компании',
	})
	settlements: SettlementRowOutput[];

	@Field(() => [SettlementRowOutput], {
		description: 'Только реализации (Реализация товаров) — дебиторская задолженность',
	})
	credits: SettlementRowOutput[];
}
