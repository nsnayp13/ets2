import { Field, Int, InputType } from '@nestjs/graphql';
import { IsInt, IsBoolean, IsOptional } from 'class-validator';

@InputType()
export class DiscountBrandUpdateInput {
	@Field(() => Int)
	@IsInt()
	accountId!: number;

	@Field(() => [DiscountBrandItemInput])
	items!: DiscountBrandItemInput[];
}

@InputType()
export class DiscountBrandItemInput {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	id?: number;

	@Field(() => Int)
	@IsInt()
	brandId!: number;

	@Field(() => Int)
	@IsInt()
	discountId!: number;

	@Field(() => Boolean)
	@IsBoolean()
	active!: boolean;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	discountNewId?: number;
}
