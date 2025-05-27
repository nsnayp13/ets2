import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OrderItem {
	@Field(() => Int)
	id: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field({ nullable: true })
	productId?: number;

	@Field({ nullable: true })
	offerId?: number;

	@Field({ nullable: true })
	priceId?: number;

	@Field({ nullable: true })
	price?: number;

	@Field({ nullable: true })
	qty?: number;
}
