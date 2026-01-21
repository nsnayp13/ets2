import { Field, Int, InputType } from '@nestjs/graphql';
import { LoyaltyCreateType } from '@ets/service';
import { IsInt, IsBoolean, IsOptional, IsArray } from 'class-validator';
import { LoyaltyBrandRateCreateNestedInput } from './loyalty-brand-rate-create-nested.input';

@InputType()
export class LoyaltyCreateInput implements LoyaltyCreateType {
	@Field(() => Int)
	@IsInt()
	companyId: number;

	@Field(() => Boolean)
	@IsBoolean()
	enabled: boolean;

	@Field(() => [LoyaltyBrandRateCreateNestedInput], { nullable: true })
	@IsOptional()
	@IsArray()
	brandRates?: LoyaltyBrandRateCreateNestedInput[];
}
