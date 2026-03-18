import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * Статус долга контрагента (cstmr.status_debt).
 */
@ObjectType()
export class StatusDebtOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true, description: 'Название' })
	name?: string | null;

	@Field({ nullable: true, description: 'Описание' })
	description?: string | null;

	@Field(() => Int, { nullable: true, description: 'Приоритет' })
	priority?: number | null;
}
