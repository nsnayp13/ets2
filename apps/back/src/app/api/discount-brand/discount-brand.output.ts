import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class DiscountBrandOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	accountId!: number;

	@Field(() => Int)
	brandId!: number;

	@Field(() => Int)
	discountId!: number;

	@Field(() => Boolean)
	active!: boolean;

	@Field(() => Int, { nullable: true })
	discountNewId?: number;
}
