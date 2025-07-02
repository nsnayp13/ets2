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
	loyaltyScope?: number;
	delivery: {
		srok: number;
		aviaSrok: number;
		aviaPrice: number;
	};
	pricelist: {
		id: number;
		isEts: boolean;
		probability: number;
		name: string;
		shortName: string;
	};
	prices: {
		price: number;
		specialPrice: number | null;
		rivalPrices: { name: string; price: number }[];
	};
	multyQty?: number;
	weight?: string;
	loyaltyBalls?: number;
};

// multyQty
// weight
// loyaltyBalls
// delivery:{
// 	srok,
// 	aviaSrok
// 	aviaPrice
// }
// pricelist:{
// 	isEts
// 	probability
// 	name
// 	shortName

// }
// prices:{
// 	price
// 	specialPrice
// 	rivalPrices:[
// 		{name, price}
// 	]
// }
