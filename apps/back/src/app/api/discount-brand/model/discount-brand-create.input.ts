import { Field, Int, InputType } from '@nestjs/graphql';
import { IsBoolean, IsInt, IsOptional } from 'class-validator';

@InputType()
export class DiscountBrandCreateInput {
	@Field(() => Int)
	@IsInt()
	accountId!: number;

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
