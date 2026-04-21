import { ObjectType, Field, Float, Int } from '@nestjs/graphql';
import { BigIntScalar } from '../../../../scalars/bigint.scalar';

@ObjectType()
export class RefundRequestUpdProductItemOutput {
	@Field(() => String, {
		nullable: true,
		description: 'Ref_Key номенклатуры 1С — для сопоставления с каталогом ETS (`product_1c`).',
	})
	nomenclatureRefKey?: string | null;

	@Field(() => String)
	nomenclatureCode: string;

	@Field(() => BigIntScalar, {
		nullable: true,
		description: 'Идентификатор `prdt.product` после сопоставления (может превышать 32-bit).',
	})
	productId?: number | null;

	@Field(() => Int, { nullable: true, description: 'Идентификатор `prdt.brand` после сопоставления.' })
	brandId?: number | null;

	@Field(() => String, { nullable: true })
	manufacturerCode?: string;

	@Field(() => String, { nullable: true })
	manufacturer?: string;

	@Field(() => String)
	article: string;

	@Field(() => String, {
		nullable: true,
		description: 'Артикул в 1С (как в УПД); для отображения. В заявку уходит article (каталог сайта).',
	})
	onecArticle?: string | null;

	@Field(() => String)
	nomenclatureName: string;

	@Field(() => Float, {
		description:
			'Количество по строке реализации (ТЧ или регистр «Товары организаций» при совпадении номенклатура+ГТД). Без вычета уже оформленных возвратов — остаток см. quantityAvailableForReturn.',
	})
	quantity: number;

	@Field(() => Float, {
		nullable: true,
		description:
			'Суммарно уже возвращено по регистру накопления «Товары организаций» (1С) по этой реализации, номенклатуре и ГТД строки.',
	})
	quantityReturnedRegister?: number | null;

	@Field(() => Float, {
		nullable: true,
		description: 'Остаток к возврату: количество из УПД минус quantityReturnedRegister (не ниже 0).',
	})
	quantityAvailableForReturn?: number | null;

	@Field(() => Float)
	price: number;

	@Field(() => Float, { nullable: true })
	sum?: number;

	@Field(() => Float, { nullable: true })
	vat?: number;

	@Field(() => String, { nullable: true, description: 'Номер ГТД (таможенная декларация)' })
	gtdNumber?: string;
}
