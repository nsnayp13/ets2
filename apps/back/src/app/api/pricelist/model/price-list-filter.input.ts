import { InputType, Int, Field } from '@nestjs/graphql';
import { IsOptional, IsArray, IsNumber, IsString, ArrayMinSize, Min } from 'class-validator';

@InputType()
export class PriceListFilterInput {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	@ArrayMinSize(1, { message: 'Ids array must contain at least one element' })
	ids?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(1, { message: 'DepartmentId must be a positive number' })
	departmentId?: number;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	@Min(1, { each: true, message: 'Each typeId must be a positive number' })
	typeIds?: number[];

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	status?: string;
}
