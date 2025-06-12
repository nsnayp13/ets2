import { ItemModel } from '../order/item.model';

export type OfferCalculatedType = {
	id: number;
	productId: number;
	name: string;
	brand: string;
	crossGroupId: number;
	price: number;
	priceCalculated: number;
	srok: number;
	rest: number;
	priceListId: number;
	inSale: boolean;
	basketItem?: ItemModel;
};
