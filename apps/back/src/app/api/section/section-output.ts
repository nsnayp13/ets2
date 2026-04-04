import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class SectionOutput {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	title?: string;

	/** Родительская секция; `null` — корень иерархии. */
	@Field(() => Int, { nullable: true })
	parentId?: number | null;
}
