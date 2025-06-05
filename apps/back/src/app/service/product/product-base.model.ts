import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ProductBase {
	@Field(() => Number)
	id: number;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	groupId?: number;
}
