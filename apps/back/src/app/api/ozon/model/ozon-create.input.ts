import { Field, Int, Float, InputType } from '@nestjs/graphql';
import { BonusPersonCreateType } from '@ets/service';
import { IsInt, IsOptional, IsBoolean, IsArray, IsNumber } from 'class-validator';

@InputType()
class OzonBrandRateCreateNestedInput {
	@Field(() => Int)
	@IsInt()
	brandId!: number;

	@Field(() => Float)
	@IsNumber()
	rate!: number;
}

@InputType()
export class OzonCreateInput implements BonusPersonCreateType {
	@Field(() => Int)
	@IsInt()
	contactPersonId: number;

	@Field(() => Int)
	@IsInt()
	phoneId: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	approved?: boolean;

	@Field(() => [OzonBrandRateCreateNestedInput], { nullable: true })
	@IsOptional()
	@IsArray()
	brandRates?: OzonBrandRateCreateNestedInput[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	departmentIds?: number[];
}
