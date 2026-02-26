import { Field, InputType, Int } from '@nestjs/graphql';
import { LoyaltyProductParamItemInput } from './loyalty-product-param-item.input';

@InputType()
export class LoyaltyProductUpdateInput {
	@Field({ description: 'ID продукта лояльности' })
	id!: string;

	@Field()
	name!: string;

	@Field({ nullable: true })
	description?: string;

	@Field(() => Int)
	price!: number;

	@Field(() => Boolean, { nullable: true, defaultValue: true })
	enabled?: boolean;

	@Field(() => Boolean, { nullable: true, defaultValue: false })
	selfmade?: boolean;

	@Field(() => Boolean, { nullable: true, defaultValue: false })
	basketProgram?: boolean;

	@Field(() => Int, { nullable: true })
	basketProgramMinSum?: number;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field(() => Int, { nullable: true, defaultValue: 1 })
	max?: number;

	@Field(() => [LoyaltyProductParamItemInput], { nullable: true })
	params?: LoyaltyProductParamItemInput[];
}
