import { ItemInterface } from '../order/basket.interface';

export interface OfferCalculatedInterface {
	id: number;
	productId: number;
	name?: string | null;
	brand: string;
	crossGroupId?: number;
	rest: number;
	inSale: boolean;
	isActual?: boolean;
	basketItem?: ItemInterface;
	loyaltyScope?: number;
	delivery: {
		srok: number;
		aviaSrok: number | null;
		aviaPrice: number | null;
	};
	pricelist: {
		id: number;
		departmentId?: number | null;
		isEts: boolean;
		probability: number;
		name: string;
		shortName: string;
	};
	prices: {
		price: number;
		specialPrice: number | null;
		rivalPrices: { name: string; price: number }[];
		priceOrigin: number;
	};
	multyQty?: number;
	weight?: string;
	oem?: string;
	hitId?: number;
}
