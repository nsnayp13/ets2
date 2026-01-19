import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class LoyaltyOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	companyId: number;

	@Field(() => Boolean)
	enabled: boolean;
}
