import { Field, InputType, Int } from '@nestjs/graphql';
import { IsOptional, IsString, IsArray, IsNumber } from 'class-validator';
import { ProductFilterType } from '@ets/service';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@InputType()
export class ProductFilterInput implements ProductFilterType {
	@Field(() => [BigIntScalar], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: number[];

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	oem?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	oemSearch?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	nameSearch?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	brand?: string;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	brandIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	typeIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	groupIds?: number[];
}
