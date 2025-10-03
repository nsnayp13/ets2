import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class DepartmentOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	title?: string;
}
