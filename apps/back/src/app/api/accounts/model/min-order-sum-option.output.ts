import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class MinOrderSumOptionOutput {
	@Field(() => Int)
	id: number;

	@Field()
	label: string;
}
