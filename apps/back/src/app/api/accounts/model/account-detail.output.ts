import { Field, ObjectType } from '@nestjs/graphql';
import { AccountBase } from './account-base.output';

@ObjectType()
export class AccountDetail extends AccountBase {
	@Field(() => Boolean)
	active: boolean;

	@Field(() => Boolean)
	complexEnabled: boolean;

	@Field(() => Number)
	minOrderSum: number;

	@Field(() => Boolean)
	apiEnabled: boolean;

	@Field(() => String)
	clientName: string;
}
