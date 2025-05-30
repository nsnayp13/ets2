import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AccountSearch {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	email: string;

	@Field(() => Boolean)
	active: boolean;

	@Field(() => String)
	clientName: string;
}
