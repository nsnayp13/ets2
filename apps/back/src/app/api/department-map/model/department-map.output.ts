import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class DepartmentMapOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	fromId: number;

	@Field(() => Int)
	toId: number;

	@Field(() => Int)
	srok: number;

	@Field(() => Number)
	coef: number;

	@Field(() => Int, { nullable: true })
	airTimeframe?: number | null;

	@Field(() => Int, { nullable: true })
	airPrice?: number | null;

	@Field(() => Boolean)
	active: boolean;

	@Field(() => Boolean)
	airActive: boolean;
}
