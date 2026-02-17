import { OfferCalculatedInterface } from '../offer/offer-calculated.interface';

export interface ItemInterface {
	id: number;
	quantity: number;
	productId?: number;
	name?: string;
	price: number;
	sum: number;
	avia: boolean;
	isActual: boolean;
	dateCreate?: Date;
	hitId?: number;
}

export interface UpdateBasketItemResult {
	item: ItemInterface | null;
	basketId: number;
	offerId: number;
	/** При удалении (qty=0) — id удалённой позиции для подписки basketItemRemoved */
	basketItemId?: number;
}

export interface RemoveItemFromBasketResult {
	removed: boolean;
	basketItemId: number;
}

export interface BasketInterface {
	id: number;
	title?: string;
	dc?: Date;
	status?: number;
	active?: boolean;
	ownerId?: string;
	visible?: boolean;
	numberListId?: string;
	offers: OfferCalculatedInterface[];
	sum?: number;
}
