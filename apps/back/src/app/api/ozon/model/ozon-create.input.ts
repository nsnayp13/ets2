import { Field, Int, InputType } from '@nestjs/graphql';
import { BonusPersonCreateType } from '@ets/service';
import { IsInt, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { OzonBrandRateCreateNestedInput } from './ozon-brand-rate-create-nested.input';
import { OzonDepartmentCreateNestedInput } from './ozon-department-create-nested.input';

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

	@Field(() => [OzonDepartmentCreateNestedInput], { nullable: true })
	@IsOptional()
	@IsArray()
	departments?: OzonDepartmentCreateNestedInput[];
}
