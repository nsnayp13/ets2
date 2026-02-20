import { UserID } from '@ets/service';
import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';
import { UserBaseOutput } from './user-base.output';

@ObjectType()
export class UserOutput {
	@Field(() => Int)
	id: UserID;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	name1c?: string;

	@Field({ nullable: true })
	secondName?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field(() => Int, { nullable: true })
	sectionId?: number | null;

	@Field(() => Int, { nullable: true })
	accountId?: number;

	@Field(() => Int, { nullable: true })
	departmentId?: number | null;

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	phoneWork?: string;

	@Field({ nullable: true })
	showInListManager?: boolean;

	@Field({ nullable: true })
	showInMonitor?: boolean;

	@Field({ nullable: true })
	isFake?: boolean;

	@Field({ nullable: true })
	shortName?: string;

	@Field({ nullable: true })
	fullName?: string;

	@Field({ nullable: true })
	position?: string;

	@Field({ nullable: true })
	showInContacts?: boolean;

	@Field(() => Int, { nullable: true })
	bitrixId?: number | null;

	@Field(() => Int, { nullable: true })
	photoFileId?: number | null;

	@Field(() => [BigIntScalar], { nullable: true })
	phonesLinked?: number[] | null;

	@Field(() => UserBaseOutput, { nullable: true })
	headUser?: UserBaseOutput;
}
