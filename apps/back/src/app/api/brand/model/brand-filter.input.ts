import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

@InputType()
export class BrandFilterInput {
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	code?: string;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string;
}
