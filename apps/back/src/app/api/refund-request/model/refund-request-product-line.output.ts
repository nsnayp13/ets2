import { ObjectType, Field, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class RefundRequestProductLineOutput {
	@Field(() => String, { nullable: true })
	article?: string | null;

	@Field(() => String)
	name: string;

	@Field(() => Int)
	qty: number;

	@Field(() => Float)
	price: number;

	@Field(() => String, { nullable: true })
	gtd?: string | null;
}
