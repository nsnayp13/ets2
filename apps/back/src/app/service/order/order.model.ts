import { Field, Int, ObjectType } from '@nestjs/graphql';

import { OrderItem } from './order-item.model';

@ObjectType()
export class Order {
	@Field(() => Int)
	id: number;

	@Field()
	dateCreate?: Date;

	@Field({ nullable: true })
	sum?: number;

	@Field({ nullable: true })
	comment?: string;

	@Field(() => [OrderItem], { nullable: true })
	items?: OrderItem[];
}
