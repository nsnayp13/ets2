import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class RefundRequestReasonOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	name: string;
}
