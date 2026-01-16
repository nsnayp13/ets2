import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OfferRequestOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	title?: string;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Date)
	dateModified: Date;

	@Field(() => Int)
	accountId: number;

	@Field(() => Int)
	userId: number;

	@Field(() => Int)
	basketId: number;

	@Field(() => Int, { nullable: true })
	orderId?: number | null;

	@Field(() => String)
	status: string;
}
