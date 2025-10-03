import { Field, Int, ObjectType } from '@nestjs/graphql';
import { CompanyListModel } from './company.model';

import { AccountBase } from '../../accounts/model/account-base.model';
import { UserOutput } from '../../users/model/user.output';

@ObjectType()
export class ClientOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int, { nullable: true })
	potential?: number | null;

	@Field(() => CompanyListModel, { nullable: true })
	company?: CompanyListModel | null;

	@Field(() => UserOutput, { nullable: true })
	responsible?: UserOutput | null;

	@Field(() => [AccountBase], { nullable: true })
	account?: AccountBase[] | null;

	@Field(() => [ContractorOutput], { nullable: true })
	contractor?: ContractorOutput[] | null;
}

@ObjectType()
export class ContractorOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	inn?: string;

	@Field({ nullable: true })
	title?: string;
}
