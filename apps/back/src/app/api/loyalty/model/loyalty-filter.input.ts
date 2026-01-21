import { InputType, Field, Int } from '@nestjs/graphql';
import { LoyaltyFilterType } from '@ets/service';
import { IsOptional, IsArray, IsNumber, IsBoolean } from 'class-validator';

@InputType()
export class LoyaltyFilterInput implements LoyaltyFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	companyIds?: number[];

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;
}
