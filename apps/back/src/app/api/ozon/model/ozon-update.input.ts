import { Field, ID, Int, InputType } from '@nestjs/graphql';
import { BonusPersonUpdateType, BonusPersonID } from '@ets/service';
import { IsString, IsInt, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { OzonBrandRateCreateNestedInput } from './ozon-brand-rate-create-nested.input';

@InputType()
export class OzonUpdateInput implements BonusPersonUpdateType {
	@Field(() => ID)
	@IsString()
	id: BonusPersonID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	contactPersonId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	phoneId?: number;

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
