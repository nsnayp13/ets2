import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserExtOutput } from './user-ext.output';
import { UserUpdateInput } from './user-update.input';
import { PartnerOutput } from '../../partner/partner.output';

@ObjectType()
export class UserOutput extends UserUpdateInput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field(() => Int, { nullable: true })
	departmentId?: number | null;

	@Field(() => Int, { nullable: true })
	customerId?: number;

	@Field(() => Int, { nullable: true })
	partnerId?: number | null;

	@Field(() => PartnerOutput, { nullable: true })
	partner?: PartnerOutput | null;

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	phoneWork?: string;

	@Field({ nullable: true })
	showInListManager?: boolean;

	@Field({ nullable: true })
	showInMonitor?: boolean;

	@Field(() => [UserExtOutput], { nullable: true })
	userExts?: UserExtOutput[];
}
