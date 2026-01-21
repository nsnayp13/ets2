import { Field, ID, Int, InputType } from '@nestjs/graphql';
import { IsString, IsOptional, IsInt } from 'class-validator';

@InputType()
export class OzonDepartmentUpdateInput {
	@Field(() => ID)
	@IsString()
	id: string;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	departmentId?: number;
}
