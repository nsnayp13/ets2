import type { ProductDimensions } from '../product/product.entity';

export type OfferCalculatedType = {
	id: number;
	productId: number;
	name: string;
	brand: string;
	crossGroupId?: number;
	rest: number;
	inSale: boolean;
	basketItem?: any; // Упрощенная версия без зависимости от ItemModel
	loyaltyScope?: number;
	delivery: {
		srok: number;
		aviaSrok: number | null;
		aviaPrice: number | null;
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
		priceOrigin: number;
	};
	multyQty?: number;
	weight?: string;
	dimensions?: ProductDimensions | null;
	oem?: string;
	hitId?: number;
};
