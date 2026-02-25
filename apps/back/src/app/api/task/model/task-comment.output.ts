import { Field, ObjectType, ID, Int } from '@nestjs/graphql';

/**
 * TaskComment Output — комментарий к задаче (как в siteapi getTask/comments).
 */
@ObjectType()
export class TaskCommentOutput {
	@Field(() => ID)
	id: string;

	@Field()
	taskId: string;

	@Field(() => Int)
	userId: number;

	@Field({ nullable: true })
	text?: string | null;

	@Field(() => Date)
	dateCreate: Date;
}
