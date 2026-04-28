import { Field, ObjectType } from '@nestjs/graphql';
import { StoPostOutput } from './sto-post.output';
import { StoRepairJobOutput } from './sto-repair-job.output';

@ObjectType()
export class StoRepairBoardOutput {
	@Field(() => Boolean)
	allowCrossPostRepair: boolean;

	@Field(() => [StoPostOutput])
	posts: StoPostOutput[];

	@Field(() => [StoRepairJobOutput])
	jobs: StoRepairJobOutput[];
}
