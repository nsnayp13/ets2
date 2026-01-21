import { Field, Int, InputType } from '@nestjs/graphql';
import { CompanyUpdateType, CompanyID } from '@ets/service';
import { IsInt, IsOptional, IsString } from 'class-validator';

@InputType()
export class CompanyPatchInput implements CompanyUpdateType {
	@Field(() => Int)
	@IsInt()
	id: CompanyID;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	code1c?: string;

	@Field({ nullable: true })
	@IsOptional()
	active?: boolean;
}
