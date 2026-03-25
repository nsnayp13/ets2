import { OfferItemApi1_3Dto } from './ext-get-offers.dto';

export type ExtGetBasketParamsDto = null;

export interface BasketItemDto {
	basketItemKey: string;
	qty: number;
	price: number;
	available: boolean;
	dc: string;
	offer: OfferItemApi1_3Dto;
}

export interface ExtGetBasketResponseDto {
	items: BasketItemDto[];
}
