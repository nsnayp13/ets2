import { InputType, Field, Float, Int } from '@nestjs/graphql';

@InputType()
export class RefundRequestProductInput {
	@Field(() => String, { nullable: true })
	article?: string | null;

	@Field(() => String, { nullable: true })
	name?: string | null;

	@Field(() => Int)
	qtyPurchased: number;

	@Field(() => Int)
	qtyReturn: number;

	@Field(() => Float, { nullable: true })
	price?: number | null;

	@Field(() => String, { nullable: true })
	brand?: string | null;

	/** Номер ГТД (как в УПД: НомерГТД) — для шаблона */
	@Field(() => String, { nullable: true })
	gtd?: string | null;
}
