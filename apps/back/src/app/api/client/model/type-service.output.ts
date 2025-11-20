import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class TypeServiceOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	description?: string;
}
