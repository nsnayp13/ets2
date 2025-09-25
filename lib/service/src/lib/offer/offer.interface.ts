export interface OfferFilterInterface {
	ids?: number[];
	crossGroupIdOld?: number;
	productIds?: number[];
	excludeProductIds?: number[];
	crossGroupId?: number;
	priceListIds?: number[];
	brandIds?: number[];
	departmentIds?: number[];
	departmentToId?: number;
	priceListActive?: boolean;
	inSale?: boolean;
	inStock?: true;
	inPartner?: true;
	basketIds?: number[];
}
