import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class MoveAddressToClientOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	addressId!: number;

	@Field(() => Int)
	clientId!: number;
}
