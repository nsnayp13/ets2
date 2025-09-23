import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { IsString, IsNumber, Min, IsOptional, IsBoolean } from 'class-validator';
import { PriceListFields } from './price-list.types';

@InputType()
export class CreatePricelistDto implements PriceListFields {
	@Field(() => String)
	@IsString()
	name!: string;

	@Field(() => Float)
	@IsNumber()
	@Min(0)
	coef!: number;

	@Field(() => Int)
	@IsNumber()
	@Min(0)
	deliveryDays!: number;

	@Field(() => Int)
	@IsNumber()
	partnerId!: number;

	@Field(() => String)
	@IsString()
	status!: string;

	@Field(() => String)
	@IsString()
	currencyId!: string;

	@Field(() => Int)
	@IsNumber()
	type!: number;

	@Field(() => Int)
	@IsNumber()
	multiplicitySaleTemplateId!: number;

	// Опциональные поля
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	updateDays?: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	priceCode1c?: string;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	trusted?: boolean;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	deliveryProb?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	deliveryProbId?: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	minSum?: string;
}
