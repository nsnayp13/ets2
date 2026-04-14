import { Field, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';
import { LoyaltyProductImageOutput } from './loyalty-product-image.output';
import { LoyaltyProductOfferOutput } from './loyalty-product-offer.output';

/**
 * LoyaltyProductParam Output
 *
 * @description GraphQL ObjectType модель для параметров продуктов лояльности
 * Содержит данные из LoyaltyProductParamEntity и связанного ProductEntity
 */
@ObjectType()
export class LoyaltyProductParamOutput {
	@Field()
	id!: string;

	@Field()
	name!: string;

	@Field(() => [LoyaltyProductImageOutput], {
		deprecationReason: 'Legacy field. Use parent loyalty product fileIds/files.',
	})
	images!: LoyaltyProductImageOutput[];

	@Field()
	oem!: string;

	@Field(() => BigIntScalar)
	productId!: number;

	@Field({ nullable: true })
	description?: string;

	@Field()
	brand!: string;

	@Field()
	price!: number;

	@Field(() => Number, { nullable: true })
	max?: number;

	@Field({ nullable: true })
	param?: string;

	@Field(() => [LoyaltyProductOfferOutput])
	offers!: LoyaltyProductOfferOutput[];
}
