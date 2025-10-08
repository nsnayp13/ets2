import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class MultiplicitySaleTemplateOutput {
	@Field(() => Int)
	id: number;

	@Field()
	name: string;

	@Field({ nullable: true })
	description?: string;
}
