import { Field, Int, InputType } from '@nestjs/graphql';
import {
	IsInt,
	IsBoolean,
	IsOptional,
	IsArray,
	ValidateNested,
	ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class DiscountBrandUpdateInput {
	@Field(() => Int)
	@IsInt()
	accountId!: number;

	@Field(() => [DiscountBrandItemInput])
	@IsArray()
	@ArrayMinSize(0)
	@ValidateNested({ each: true })
	@Type(() => DiscountBrandItemInput)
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
