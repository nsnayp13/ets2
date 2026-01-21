import { Field, ObjectType, Int, Float } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class OfferOutput {
	@Field(() => String)
	id!: string;

	@Field()
	dateCreate!: Date;

	@Field(() => BigIntScalar)
	productId!: number;

	@Field(() => Int, { nullable: true })
	priceListId?: number;

	@Field(() => Float, { nullable: true })
	price?: number | null;

	@Field(() => String, { nullable: true })
	cost?: string;

	@Field(() => Int)
	rest!: number;

	@Field(() => Boolean, { description: 'is_actual db name' })
	active!: boolean;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => String, { nullable: true })
	weight?: string;

	@Field(() => Float, { nullable: true })
	minPrice?: number;

	@Field(() => Int)
	multQtySale!: number;
}
