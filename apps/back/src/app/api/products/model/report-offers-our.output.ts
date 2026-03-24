import { ApiProperty } from '@nestjs/swagger';

class DimensionsOutput {
	@ApiProperty({ nullable: true })
	width?: number | null;

	@ApiProperty({ nullable: true })
	height?: number | null;

	@ApiProperty({ nullable: true })
	depth?: number | null;
}

/**
 * Output-модель отчёта "Наличие" (offer_stock_mv / offer_stock_mv_3).
 * Entity не используется — данные из материализованного представления.
 */
export class ReportOffersOurOutput {
	@ApiProperty({ description: 'Порядковый номер строки' })
	id: number;

	@ApiProperty()
	product_id: number;

	@ApiProperty()
	group_id: number;

	@ApiProperty({ description: 'Бренд' })
	code: string;

	@ApiProperty({ description: 'Артикул' })
	oem: string;

	@ApiProperty({ description: 'Наименование' })
	name: string;

	@ApiProperty({ description: 'Вес товара', nullable: true })
	weight: string | null;

	@ApiProperty({ description: 'Габариты товара (jsonb)', nullable: true, type: DimensionsOutput })
	dimensions: DimensionsOutput | null;

	@ApiProperty({ description: 'Ширина товара', nullable: true })
	width: number | null;

	@ApiProperty({ description: 'Высота товара', nullable: true })
	height: number | null;

	@ApiProperty({ description: 'Глубина товара', nullable: true })
	depth: number | null;

	@ApiProperty({ description: 'Наименьшая цена из складов' })
	price: number;

	@ApiProperty({ description: 'Остаток' })
	rest: number;

	@ApiProperty({ description: 'ID подразделений (строка из БД)' })
	department_ids: string;

	@ApiProperty({ description: 'Названия подразделений через запятую', nullable: true })
	departments_agg: string | null;

	@ApiProperty({ description: 'Предложений по артикулу', nullable: true })
	offer_product_count: number | null;

	@ApiProperty({ description: '(ТМ,Армтек и др.) Предложений по артикулу', nullable: true })
	rival_main_offer_product_count: number | null;

	@ApiProperty({ description: 'Предложений по кроссгруппе', nullable: true })
	offer_cross_count: number | null;

	@ApiProperty({ description: '(1г) Пробоев по кроссгруппе', nullable: true })
	hit_cross_count: number | null;

	@ApiProperty({ description: 'Кроссы: code|oem через запятую', nullable: true })
	crosses_agg: string | null;

	@ApiProperty({ description: 'ID товаров кросс-группы через запятую', nullable: true })
	crosses_ids: string | null;

	@ApiProperty({ description: 'Фото товара (одно)', nullable: true })
	photo: string | null;

	@ApiProperty({ description: 'Все фото товара через запятую', nullable: true })
	photos_agg: string | null;

	@ApiProperty({ description: 'Артикулы кросс-группы через запятую', nullable: true })
	agg_articles: string | null;
}
