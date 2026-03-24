/**
 * Модель строки отчёта "Наличие" (offer_stock_mv / offer_stock_mv_3).
 * Числовые поля — string | number, т.к. PostgreSQL/драйвер может отдавать bigint как строку.
 */
export interface ReportOffersOurRow {
	id: number;
	/** Может прийти строкой из БД */
	product_id: number | string;
	group_id: number | string;
	code: string;
	oem: string;
	name: string;
	weight?: string | null;
	dimensions?: {
		width?: number | null;
		height?: number | null;
		depth?: number | null;
	} | null;
	width?: number | null;
	height?: number | null;
	depth?: number | null;
	price: number;
	/** Есть в offer_stock_mv_3, в старом view может отсутствовать */
	rest?: number | null;
	department_ids: string;
	departments_agg?: string | null;
	offer_product_count: number | string | null;
	rival_main_offer_product_count: number | string | null;
	offer_cross_count: number | string | null;
	hit_cross_count: number | string | null;
	crosses_agg?: string | null;
	crosses_ids?: string | null;
	photo?: string | null;
	photos_agg?: string | null;
	agg_articles?: string | null;
	barcodes?: string | null;
}
