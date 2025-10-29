import { HitID, HitOfferID } from '@ets/service';
import { Field, Int, ObjectType, Float } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * HitOffer Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class HitOfferOutput {
	@Field(() => BigIntScalar)
	id: HitOfferID;

	@Field(() => Float)
	price: number;

	@Field(() => Int, { nullable: true })
	srok?: number;

	@Field(() => Int, { nullable: true })
	rest?: number;

	// FK поля для DataLoaders
	@Field(() => BigIntScalar)
	hitId!: HitID;

	@Field(() => BigIntScalar)
	offerId!: number;
}
