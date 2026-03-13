import { OfferCalculatedInterface } from '../offer/offer-calculated.interface';
import { KitInterface } from '../kit/kit.interface';
import { AlternativeInterface } from '../alternative/alternative.interface';
import { ComplexReplaceInterface } from '../complex/complex-replace.interface';
import { ProductStockInterface } from './product-stock.interface';
import { ProductParamInterface } from './product-param.interface';

export interface ProductOfferInterface {
	product: {
		id: number;
		oem: string;
		brand: string;
		name?: string;
		groupId?: number | null;
	};
	offers: OfferCalculatedInterface[];
	images: {
		id: number;
		path: string;
		productId: number;
		brand?: string;
		oem?: string;
	}[];
	kits?: KitInterface[];
	alternatives?: AlternativeInterface[];
	complexReplaces?: ComplexReplaceInterface[];
	associated?: ProductStockInterface[];
	params?: ProductParamInterface[];
}
