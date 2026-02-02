import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsNotEmpty } from 'class-validator';

/**
 * Move Contractor To Client Input - GraphQL InputType для перепривязки контрагента к клиенту
 *
 * @description Input модель для мутации переноса контрагента к клиенту.
 */
@InputType()
export class MoveContractorToClientInput {
	@Field(() => Int, { description: 'ID контрагента' })
	@IsInt()
	@IsNotEmpty()
	contractorId!: number;

	@Field(() => Int, { description: 'ID клиента' })
	@IsInt()
	@IsNotEmpty()
	clientId!: number;
}
