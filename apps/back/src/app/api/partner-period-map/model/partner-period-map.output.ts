import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class PartnerPeriodMapOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	periodTypeId: number;

	@Field(() => Int)
	fromId: number;

	@Field(() => Int)
	toId: number;

	@Field(() => Int)
	days: number;
}
