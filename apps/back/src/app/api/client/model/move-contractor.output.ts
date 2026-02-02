import { Field, ObjectType, Int } from '@nestjs/graphql';

/**
 * Move Contractor To Client Output - GraphQL ObjectType для результата перепривязки контрагента
 *
 * @description Output модель для мутации переноса контрагента к клиенту.
 */
@ObjectType()
export class MoveContractorToClientOutput {
	@Field(() => Int, { description: 'ID связи контрагента с клиентом' })
	id!: number;

	@Field(() => Int, { description: 'ID контрагента' })
	contractorId!: number;

	@Field(() => Int, { description: 'ID клиента' })
	clientId!: number;
}
