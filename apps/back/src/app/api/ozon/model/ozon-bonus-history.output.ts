import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('OzonBonusHistory')
export class OzonBonusHistoryOutput {
	@Field(() => ID)
	id!: string;

	@Field()
	title!: string;

	@Field({ nullable: true })
	userName?: string | null;

	@Field({ nullable: true })
	type?: string | null;

	@Field({ nullable: true })
	subtype?: string | null;

	@Field(() => Date)
	date!: Date;

	@Field(() => Int)
	points!: number;
}
