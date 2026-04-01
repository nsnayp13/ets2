import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class MoveContactToClientOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	contactId!: number;

	@Field(() => Int)
	clientId!: number;
}
