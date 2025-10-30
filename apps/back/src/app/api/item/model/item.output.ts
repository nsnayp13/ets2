import { HitID, ItemID } from '@ets/service';
import { Field, Int, ObjectType, Float } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Item Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class ItemOutput {
	@Field(() => BigIntScalar)
	id: ItemID;

	@Field(() => Int, { nullable: true })
	statusId?: number;

	@Field({ nullable: true })
	dateCreate?: Date;

	@Field(() => BigIntScalar, { nullable: true })
	offerId?: number;

	@Field(() => Int, { nullable: true })
	accountId?: number;

	@Field(() => Float, { nullable: true })
	qty?: number;

	@Field(() => Int, { nullable: true })
	orderId?: number;

	@Field(() => Float)
	price: number;

	@Field(() => Int, { nullable: true })
	basketId?: number;

	@Field(() => BigIntScalar, { nullable: true })
	hitId?: HitID;

	@Field({ nullable: true })
	avia?: boolean;
}
