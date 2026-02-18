import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class ComponentOutput {
	@Field(() => Int)
	id: number;

	@Field()
	name: string;

	@Field({ nullable: true })
	title?: string;

	@Field({ nullable: true })
	desc?: string;

	@Field(() => Int)
	moduleId: number;
}
