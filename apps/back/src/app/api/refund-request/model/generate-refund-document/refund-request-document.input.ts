import { InputType, Field } from '@nestjs/graphql';
import { BigIntScalar } from '../../../../scalars/bigint.scalar';

@InputType()
export class RefundRequestDocumentInput {
	@Field(() => String)
	documentNumber: string;

	@Field(() => String)
	documentDate: string;

	/** Выбранная строка `ordr.realization` (как в `findUpds.realizationId`). */
	@Field(() => BigIntScalar, { nullable: true })
	realizationId?: number | null;
}
