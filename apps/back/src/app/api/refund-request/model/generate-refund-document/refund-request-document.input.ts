import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class RefundRequestDocumentInput {
	@Field(() => String)
	documentNumber: string;

	@Field(() => String)
	documentDate: string;

	/** Выбранная строка `ordr.realization` (как в `findUpds.realizationId`). */
	@Field(() => Int, { nullable: true })
	realizationId?: number | null;
}
