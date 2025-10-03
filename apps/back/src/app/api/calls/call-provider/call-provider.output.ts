import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class CallProviderOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;
}
