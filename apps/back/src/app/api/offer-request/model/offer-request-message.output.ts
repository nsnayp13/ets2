import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OfferRequestMessageOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	offerRequestId: number;

	@Field(() => String)
	role: string;

	@Field(() => String)
	content: string;

	@Field(() => String)
	attachmentType: string;

	@Field(() => String, { nullable: true })
	attachmentUrl?: string;

	@Field(() => Date)
	dateCreate: Date;
}
