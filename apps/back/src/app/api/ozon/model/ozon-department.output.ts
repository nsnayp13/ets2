import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class OzonDepartmentOutput {
	@Field(() => ID)
	id: string;

	@Field(() => ID)
	bonusPersonId: string;

	@Field(() => Int)
	departmentId: number;
}
