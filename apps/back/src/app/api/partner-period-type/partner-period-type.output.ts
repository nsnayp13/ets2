import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class PartnerPeriodTypeOutput {
	@Field(() => Int)
	id: number;

	@Field()
	name: string;
}
