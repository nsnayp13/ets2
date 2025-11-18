import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsBoolean } from 'class-validator';

@InputType()
export class ProductCrossesFilterInput {
	@Field({ nullable: true })
	@IsOptional()
	@IsBoolean()
	hasCatalogs?: boolean;
}
