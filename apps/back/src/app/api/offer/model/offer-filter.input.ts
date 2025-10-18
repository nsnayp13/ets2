import { Field, InputType, Int } from '@nestjs/graphql';
import { IsArray, IsBoolean, IsNumber, IsOptional } from 'class-validator';
import { OfferFilterType } from '@ets/service';

@InputType()
export class OfferFilterInput implements OfferFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	productIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	priceListIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	brandIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	basketIds?: number[];

	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	active?: boolean;
}
