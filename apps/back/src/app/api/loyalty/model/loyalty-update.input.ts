import { Field, Int, InputType } from '@nestjs/graphql';
import { LoyaltyUpdateType, LoyaltyID } from '@ets/service';
import { IsInt, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { LoyaltyBrandRateCreateNestedInput } from './loyalty-brand-rate-create-nested.input';

@InputType()
export class LoyaltyUpdateInput implements LoyaltyUpdateType {
	@Field(() => Int)
	@IsInt()
	id: LoyaltyID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	companyId?: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;

	@Field(() => [LoyaltyBrandRateCreateNestedInput], { nullable: true })
	@IsOptional()
	@IsArray()
	brandRates?: LoyaltyBrandRateCreateNestedInput[];
}
