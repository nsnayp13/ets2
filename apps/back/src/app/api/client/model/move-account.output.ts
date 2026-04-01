import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class MoveAccountToClientOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	accountId!: number;

	@Field(() => Int)
	clientId!: number;
}
