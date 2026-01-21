import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class UserBaseOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	lastName?: string;

	@Field({ nullable: true })
	shortName?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field({ nullable: true })
	email?: string;

	@Field(() => Int, { nullable: true })
	photoFileId?: number | null;
}
