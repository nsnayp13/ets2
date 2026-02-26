import { Field, InputType, Int } from '@nestjs/graphql';
import {
	IsArray,
	IsBoolean,
	IsInt,
	IsNotEmpty,
	IsOptional,
	IsString,
	ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LoyaltyProductParamItemInput } from './loyalty-product-param-item.input';

@InputType()
export class LoyaltyProductUpdateInput {
	@Field({ description: 'ID продукта лояльности' })
	@IsString()
	@IsNotEmpty()
	id!: string;

	@Field()
	@IsString()
	@IsNotEmpty()
	name!: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	description?: string;

	@Field(() => Int)
	@IsInt()
	price!: number;

	@Field(() => Boolean, { nullable: true, defaultValue: true })
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;

	@Field(() => Boolean, { nullable: true, defaultValue: false })
	@IsOptional()
	@IsBoolean()
	selfmade?: boolean;

	@Field(() => Boolean, { nullable: true, defaultValue: false })
	@IsOptional()
	@IsBoolean()
	onOrder?: boolean;

	@Field(() => Boolean, { nullable: true, defaultValue: false })
	@IsOptional()
	@IsBoolean()
	basketProgram?: boolean;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	basketProgramMinSum?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	typeId?: number;

	@Field(() => Int, { nullable: true, defaultValue: 1 })
	@IsOptional()
	@IsInt()
	max?: number;

	@Field(() => [LoyaltyProductParamItemInput], { nullable: true })
	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type(() => LoyaltyProductParamItemInput)
	params?: LoyaltyProductParamItemInput[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	fileIds?: number[] | null;
}
