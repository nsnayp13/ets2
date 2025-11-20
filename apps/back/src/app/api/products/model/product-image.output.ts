import { Field, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class ProductImageOutput {
	@Field(() => BigIntScalar)
	id!: number;

	@Field()
	path!: string;

	@Field(() => BigIntScalar)
	productId!: number;
}
