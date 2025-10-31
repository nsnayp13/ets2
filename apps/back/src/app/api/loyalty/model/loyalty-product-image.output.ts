import { Field, ObjectType } from '@nestjs/graphql';

/**
 * LoyaltyProductImage Output
 *
 * @description GraphQL ObjectType модель для изображений продуктов лояльности
 */
@ObjectType()
export class LoyaltyProductImageOutput {
	@Field()
	id!: string;

	@Field()
	name!: string;

	@Field()
	path!: string;

	@Field({ nullable: true })
	extension?: string | null;

	@Field({ nullable: true })
	blob?: string | null;
}
