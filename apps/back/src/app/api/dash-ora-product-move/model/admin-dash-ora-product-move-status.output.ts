import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('AdminDashOraProductMoveStatusOutput')
export class AdminDashOraProductMoveStatusOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => String)
	name!: string;
}
