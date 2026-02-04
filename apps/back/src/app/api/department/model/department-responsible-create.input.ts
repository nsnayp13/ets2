import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, Min } from 'class-validator';

@InputType()
export class DepartmentResponsibleCreateInput {
	@Field(() => Int)
	@IsInt()
	@Min(1)
	companyId!: number;

	@Field(() => Int)
	@IsInt()
	@Min(1)
	departmentId!: number;

	@Field(() => Int)
	@IsInt()
	@Min(1)
	responsibleId!: number;
}
