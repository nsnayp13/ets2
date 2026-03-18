import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class OzonDepartmentOutput {
	@Field(() => ID)
	id: string;

	@Field(() => Int)
	bonusPersonId: number;

	@Field(() => Int)
	departmentId: number;
}
