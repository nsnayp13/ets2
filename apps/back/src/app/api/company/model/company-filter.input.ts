import { InputType, Field, Int } from '@nestjs/graphql';
import { CompanyFilterInterface } from '@ets/service';
import { IsOptional, IsArray, IsNumber } from 'class-validator';

@InputType()
export class CompanyFilterInput implements CompanyFilterInterface {
	@Field(() => [Int], { nullable: true, description: 'Filter by company IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	ids?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by department IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by client IDs' })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	clientIds?: number[];
}
