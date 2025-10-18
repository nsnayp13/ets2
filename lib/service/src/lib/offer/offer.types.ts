/**
 * @description TypeScript типы для согласованности интерфейсов между lib/service и приложениями
 */

export type OfferFilterType = {
	ids?: number[];
	productIds?: number[];
	priceListIds?: number[];
	brandIds?: number[];
	active?: boolean;
	basketIds?: number[];
};
