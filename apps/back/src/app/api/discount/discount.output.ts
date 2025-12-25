import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class DiscountOutput {
	@Field(() => Int)
	id!: number;

	@Field({ nullable: true })
	name?: string;

	@Field(() => Float, { nullable: true })
	coef?: number;

	@Field(() => Int, { nullable: true })
	s?: number;
}
