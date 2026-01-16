import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Payload для subscription изменений товаров в проценке
 * Все поля опциональны, так как при удалении доступны только id и action
 */
@ObjectType()
export class OfferRequestItemChangedOutput {
	@Field(() => Int, { nullable: true })
	id?: number;

	@Field(() => Int, { nullable: true })
	offerRequestId?: number;

	@Field(() => BigIntScalar, { nullable: true })
	productId?: number;

	@Field(() => BigIntScalar, { nullable: true })
	hitId?: number;

	@Field(() => Int, { nullable: true })
	quantity?: number;

	@Field(() => Int, { nullable: true })
	order?: number;

	@Field(() => Date, { nullable: true })
	dateCreate?: Date;

	@Field(() => String)
	action: 'added' | 'updated' | 'removed';
}
