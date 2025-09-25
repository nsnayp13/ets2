import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AccountBase {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	email: string;

	@Field(() => Boolean)
	active: boolean;
}
