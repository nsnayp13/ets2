import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class StoRepairStageOutput {
	@Field(() => String)
	status: string;

	@Field(() => String)
	postId: string;

	@Field(() => Int)
	startSlot: number;

	@Field(() => Int)
	duration: number;
}
