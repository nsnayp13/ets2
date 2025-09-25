import { Field, Int, ObjectType } from '@nestjs/graphql';
import { CompanyListModel } from './company.model';
import { User } from '../../users/model/user.model';
import { AccountBase } from '../../accounts/model/account-base.model';

@ObjectType()
export class ClientOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int, { nullable: true })
	potential?: number | null;

	@Field(() => CompanyListModel, { nullable: true })
	company?: CompanyListModel | null;

	@Field(() => User, { nullable: true })
	responsible?: User | null;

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
