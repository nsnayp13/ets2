import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ClientRefundRequestSummary {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	key: string;

	@Field(() => GraphQLISODateTime, { nullable: true })
	dateCreate?: Date;

	@Field(() => String)
	documentNumber: string;

	@Field(() => GraphQLISODateTime, { nullable: true })
	documentDate?: Date;

	@Field(() => Int)
	statusId: number;

	@Field(() => String)
	statusName: string;

	@Field(() => String)
	reasonName: string;

	@Field(() => String, { nullable: true })
	contractorTitle?: string;
}
