import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ItemModel {
	@Field(() => ID)
	id: number;

	@Field(() => Number)
	quantity: number;

	@Field(() => String, { nullable: true })
	productId?: string;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => Number, { nullable: true })
	price?: number;

	@Field(() => Number, { nullable: true })
	sum?: number;

	@Field(() => Date, { nullable: true })
	dateCreate?: Date;

	@Field(() => Boolean, { nullable: true })
	isActual?: boolean;

	@Field(() => Boolean, { nullable: true })
	avia?: boolean;

	@Field(() => Number, {
		nullable: true,
		description: 'Идентификатор hit (пробоя) для товара в корзине',
	})
	hitId?: number;
}
