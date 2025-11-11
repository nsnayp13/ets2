import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CatalogLevelOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int, { nullable: true })
	parentId: number | null;

	@Field({ nullable: true })
	name: string;

	@Field({ nullable: true })
	description?: string;

	@Field({ nullable: true })
	url?: string;

	@Field({ nullable: true })
	imagePath?: string;

	@Field({ nullable: true })
	productId: string | null;

	@Field({ nullable: true })
	productNumber?: string;

	@Field(() => Int, { nullable: true })
	topId: number | null;

	@Field(() => Int, { nullable: true })
	catalogLevelTypeId: number | null;

	@Field()
	isFoundProduct: boolean;

	@Field({ nullable: true })
	hasChild: boolean | null;

	@Field(() => Int, { nullable: true })
	hitsCount?: number | null;
}
