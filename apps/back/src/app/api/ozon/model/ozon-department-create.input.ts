import { Field, ID, Int, InputType } from '@nestjs/graphql';
import { IsString, IsInt } from 'class-validator';

@InputType()
export class OzonDepartmentCreateInput {
	@Field(() => ID)
	@IsString()
	bonusPersonId: string;

	@Field(() => Int)
	@IsInt()
	departmentId: number;
}
