import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { IsString, IsNumber, Min, IsOptional, IsBoolean, IsArray, IsEmail } from 'class-validator';
import { AutoLoadEmailSettings, PriceListCreateType } from '@ets/service';

@InputType()
export class PricelistCreateInput implements PriceListCreateType {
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
	departmentId!: number;

	@Field(() => String)
	@IsString()
	status!: string;

	@Field(() => String)
	@IsString()
	currencyId!: string;

	@Field(() => Float, { nullable: true })
	@IsOptional()
	@IsNumber()
	currencyValue?: number;

	@Field(() => Int)
	@IsNumber()
	typeId!: number;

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

	// Auto loading поля
	@Field(() => [String], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	autoLoadingFormulas?: string[];

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsEmail()
	autoLoadingEmail?: string;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	autoLoadingEnabled?: boolean;

	@Field(() => GraphQLJSON, { nullable: true })
	@IsOptional()
	autoLoadEmailSettings?: AutoLoadEmailSettings | null;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	uploadMapping?: number[];

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	onecId?: string;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	contractorId?: number;
}
