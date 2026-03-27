import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class RefundRequestStatusOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	name: string;
}
