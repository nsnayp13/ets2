import { Field, GraphQLISODateTime, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductHitHistory {
	@Field(() => String)
	id: string;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field({ nullable: true })
	productId?: number;

	@Field(() => GraphQLISODateTime)
	dateCreate?: Date;
}
