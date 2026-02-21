import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class CreateRefundRequestResult {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	uuid?: string | null;

	@Field(() => String)
	documentNumber: string;
}
