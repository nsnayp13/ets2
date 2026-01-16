import { OfferCalculatedInterface } from '../offer/offer-calculated.interface';

export interface ItemInterface {
	id: number;
	quantity: number;
	productId?: string;
	name?: string;
	price: number;
	sum: number;
	avia: boolean;
	isActual: boolean;
	dateCreate?: Date;
	hitId?: number;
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
