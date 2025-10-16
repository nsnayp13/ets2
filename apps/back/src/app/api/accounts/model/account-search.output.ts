import { Field, ObjectType } from '@nestjs/graphql';
import { AccountBase } from './account-base.output';

@ObjectType()
export class AccountSearch extends AccountBase {
	@Field(() => String, { nullable: true })
	clientName?: string;
}
