import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductSearch {
	@Field(() => Number)
	id: number;

	@Field()
	crossInStock?: boolean;

	@Field()
	crossInPartner?: boolean;

	@Field()
	productInStock?: boolean;

	@Field()
	productInPartner?: boolean;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field(() => Number)
	hitId: number;

	@Field({ nullable: true })
	hitKey?: string;

	@Field({ nullable: true })
	total?: number;

	@Field({ nullable: true })
	department?: number;
}
