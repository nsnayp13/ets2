import { Field, Int, ObjectType } from '@nestjs/graphql';

/**
 * LoyaltyProductOffer Output
 *
 * @description GraphQL ObjectType модель для предложений продуктов лояльности
 */
@ObjectType()
export class LoyaltyProductOfferOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	srok!: number;

	@Field(() => Int)
	qty!: number;

	@Field()
	price!: number;

	@Field(() => Int)
	departmentId!: number;
}
