import { Field, ObjectType, Int } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class ProductParamOutput {
	@Field(() => BigIntScalar)
	id!: number;

	@Field()
	name!: string;

	@Field({ nullable: true })
	value?: string;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field(() => BigIntScalar)
	productId!: number;
}
