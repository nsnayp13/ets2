import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import { IsString, IsNumber, Min, IsOptional, IsBoolean, IsArray, IsEmail } from 'class-validator';
import { AutoLoadEmailSettings, PriceListUpdateType } from '@ets/service';

@InputType()
export class PriceListUpdateInput implements PriceListUpdateType {
	@Field(() => Int)
	@IsNumber()
	id!: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	name?: string;

	@Field(() => Float, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	coef?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	deliveryDays?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	updateDays?: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	status?: string;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	currencyId?: string;

	@Field(() => Float, { nullable: true })
	@IsOptional()
	@IsNumber()
	currencyValue?: number;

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
	typeId?: number;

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

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	multiplicitySaleTemplateId?: number;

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
