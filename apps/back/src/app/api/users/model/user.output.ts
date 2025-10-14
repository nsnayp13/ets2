import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class UserOutput {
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

	@Field({ nullable: true })
	email?: string;

	@Field({ nullable: true })
	phoneWork?: string;

	@Field({ nullable: true })
	showInListManager?: boolean;

	@Field({ nullable: true })
	showInMonitor?: boolean;

	@Field(() => Int, { nullable: true })
	partnerId?: number | null;

	// Связанные объекты реализованы через @ResolveField в UserResolver
	// @Field(() => PartnerOutput, { nullable: true })
	// partner?: PartnerOutput | null;
	//
	// @Field(() => [UserExtOutput], { nullable: true })
	// userExts?: UserExtOutput[];
}
