import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class StoPostOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	code: string;

	@Field(() => String)
	name: string;

	@Field(() => String)
	responsibleName: string;

	@Field(() => Int)
	sortOrder: number;

	@Field(() => Boolean)
	isActive: boolean;
}
