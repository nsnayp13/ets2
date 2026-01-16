import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class CompanyOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	code1c?: string;

	@Field({ nullable: true })
	active?: boolean;

	@Field({ nullable: true })
	dateCreate?: Date;

	@Field(() => Float, { nullable: true })
	loyaltyScope?: number;

	@Field(() => Float, { nullable: true })
	ozonScope?: number;
}
