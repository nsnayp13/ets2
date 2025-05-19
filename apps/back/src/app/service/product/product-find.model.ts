import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductFind {
	@Field(() => Int)
	id: number;

	@Field()
	availCrossOnStore?: boolean;

	@Field()
	availCrossPartner?: boolean;

	@Field()
	availSelfOnStore?: boolean;

	@Field()
	availSelfPartner?: boolean;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field({ nullable: true })
	hitKey?: string;

	@Field({ nullable: true })
	total?: number;

	@Field({ nullable: true })
	department?: number;
}
