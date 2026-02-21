import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class UpdRecentRequestIdType {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	uid: string;

	@Field(() => String)
	date: string;
}
