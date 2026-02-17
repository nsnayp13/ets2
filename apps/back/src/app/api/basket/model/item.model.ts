import { Field, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class ItemModel {
	@Field(() => BigIntScalar, { description: 'ID элемента корзины' })
	id: number;

	@Field(() => Number)
	quantity: number;

	@Field(() => BigIntScalar, { nullable: true, description: 'ID продукта (offer/product)' })
	productId?: number;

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
