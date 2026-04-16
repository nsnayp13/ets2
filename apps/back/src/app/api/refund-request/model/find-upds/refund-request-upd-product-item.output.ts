import { ObjectType, Field, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class RefundRequestUpdProductItemOutput {
	@Field(() => String, {
		nullable: true,
		description: 'Ref_Key номенклатуры 1С — для сопоставления с каталогом ETS (`product_1c`).',
	})
	nomenclatureRefKey?: string | null;

	@Field(() => String)
	nomenclatureCode: string;

	@Field(() => Int, { nullable: true, description: 'Идентификатор `prdt.product` после сопоставления.' })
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

	@Field(() => Float)
	quantity: number;

	@Field(() => Float)
	price: number;

	@Field(() => Float, { nullable: true })
	sum?: number;

	@Field(() => Float, { nullable: true })
	vat?: number;

	@Field(() => String, { nullable: true, description: 'Номер ГТД (таможенная декларация)' })
	gtdNumber?: string;
}
