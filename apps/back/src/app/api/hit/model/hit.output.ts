import { HitID } from '@ets/service';
import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Hit Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class HitOutput {
	@Field(() => Int)
	id: HitID;

	@Field({ nullable: true })
	text?: string;

	@Field({ nullable: false })
	dateCreate: Date;

	@Field(() => Int, { nullable: true })
	type?: number;

	@Field({ nullable: true })
	inStock?: boolean;

	@Field(() => Int, { nullable: true })
	qtyBestOffer?: number;

	@Field({ nullable: true })
	priceBestOffer?: string;

	// FK поля для DataLoaders
	@Field(() => BigIntScalar, { nullable: true })
	productId?: number;

	@Field(() => Int)
	accountId!: number;

	@Field(() => Int, { nullable: true })
	userId?: number;

	@Field(() => Int, { nullable: true })
	catalogLevelId?: number;

	// ResolveField поля для проверки статуса ItemEntity
	@Field({ nullable: true })
	isInBasket?: boolean;

	@Field({ nullable: true })
	isInOrder?: boolean;
}
