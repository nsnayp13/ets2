import { HitID, HitOfferID } from '@ets/service';
import { Field, Int, ObjectType, Float } from '@nestjs/graphql';

/**
 * HitOffer Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class HitOfferOutput {
	@Field(() => Int)
	id: HitOfferID;

	@Field(() => Float)
	price: number;

	@Field(() => Int, { nullable: true })
	srok?: number;

	@Field(() => Int, { nullable: true })
	rest?: number;

	// FK поля для DataLoaders
	@Field(() => Int)
	hitId!: HitID;

	@Field(() => Int)
	offerId!: number;
}
