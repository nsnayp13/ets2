import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsBoolean, IsOptional, MinLength, IsEnum } from 'class-validator';
import { Period } from '@ets/types/period';

@InputType()
export class UserTableFilterCreateInput {
	@Field()
	@IsString()
	@MinLength(1)
	tableName: string;

	@Field()
	@IsString()
	@MinLength(1)
	name: string;

	@Field()
	@IsString()
	dxState: string; // JSON строка с состоянием DevExtreme

	@Field(() => Period, { nullable: true })
	@IsEnum(Period)
	@IsOptional()
	dateSuggestType?: Period;

	@Field({ nullable: true })
	@IsBoolean()
	@IsOptional()
	shared?: boolean;
}
