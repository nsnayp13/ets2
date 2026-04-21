import { InputType, Field, Float, Int } from '@nestjs/graphql';
import { BigIntScalar } from '../../../../scalars/bigint.scalar';

@InputType()
export class RefundRequestProductInput {
	@Field(() => BigIntScalar, { nullable: true })
	productId?: number | null;

	@Field(() => Int, { nullable: true })
	brandId?: number | null;

	@Field(() => String, { nullable: true })
	article?: string | null;

	/** Ref_Key номенклатуры 1С (как в `findUpdDocument` → `nomenclatureCode`). */
	@Field(() => String, { nullable: true })
	nomenclatureCode?: string | null;

	@Field(() => String, { nullable: true })
	name?: string | null;

	@Field(() => Int)
	qtyPurchased: number;

	@Field(() => Int)
	qtyReturn: number;

	@Field(() => Float, { nullable: true })
	price?: number | null;

	/** Номер ГТД (как в УПД: НомерГТД) — для шаблона */
	@Field(() => String, { nullable: true })
	gtd?: string | null;
}
