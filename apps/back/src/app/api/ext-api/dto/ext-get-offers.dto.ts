export interface ExtGetOffersParamsDto {
	key: string;
}

export interface OfferPricelistDto {
	title: string;
	prob: number;
}

export interface OfferItemApi1_3Dto {
	/** Зашифрованный ключ {offerId, hitId} для передачи в extAddToBasket */
	offerKey: string;
	oem: string;
	brand: string;
	price: number;
	rest: number | '>10';
	title: string;
	mult_qty_sale: number | null;
	srok: number;
	pricelist: OfferPricelistDto;
}

export type ExtGetOffersResponseDto = OfferItemApi1_3Dto[];

export interface ExtGetOffersErrorDto {
	error: true;
	code: 400 | 502;
}
