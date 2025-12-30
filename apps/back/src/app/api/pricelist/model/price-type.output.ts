import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class PriceTypeOutput {
	@Field(() => Int)
	id!: number;

	@Field({ nullable: true })
	name?: string;

	@Field()
	visible!: boolean;
}
