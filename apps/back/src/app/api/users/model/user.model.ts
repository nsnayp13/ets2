import { Field, Int, ObjectType, InputType } from '@nestjs/graphql';
import { Partner } from '../../system/model/partner.model';

@ObjectType()
export class User {
	@Field(() => Int)
	id: number;

	@Field()
	name?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field({ nullable: true })
	departmentId?: number;

	@Field({ nullable: true })
	customerId?: number;

	@Field({ nullable: true })
	partnerId?: number;

	@Field(() => Partner, { nullable: true })
	partner?: Partner;

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	phoneWork?: string;

	@Field({ nullable: true })
	showInListManager?: boolean;

	@Field({ nullable: true })
	showInMonitor?: boolean;
}

@InputType()
export class UserCreateInput {
	@Field()
	name: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field({ nullable: true })
	departmentId?: number;

	@Field({ nullable: true })
	customerId?: number;

	@Field({ nullable: true })
	partnerId?: number;

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	phoneWork?: string;

	@Field({ nullable: true })
	showInListManager?: boolean;

	@Field({ nullable: true })
	showInMonitor?: boolean;
}

@InputType()
export class UserUpdateInput extends UserCreateInput {
	@Field(() => Int)
	id: number;
}
