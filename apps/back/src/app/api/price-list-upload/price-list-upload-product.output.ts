import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../scalars/bigint.scalar';
import { ProductOutput } from '../products/model/product.output';

@ObjectType()
export class PriceListUploadProductOutput {
	@Field(() => Int)
	id!: number;

	@Field(() => Int)
	qty!: number;

	@Field(() => Float)
	price!: number;

	@Field(() => Float, { nullable: true })
	priceWithMarkup?: number | null;

	@Field()
	name!: string;

	@Field()
	dateCreate!: Date;

	@Field(() => BigIntScalar, { nullable: true })
	productId?: number | null;

	@Field(() => ProductOutput, { nullable: true })
	product?: ProductOutput | null;
}
