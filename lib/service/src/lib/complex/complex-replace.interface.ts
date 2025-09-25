import { StockType } from '../product/stock/stock-type.enum';

export interface ComplexProductInterface {
	id: number;
	oem: string;
	brand: string;
	name: string;
	qty: number;
	searchEnabled: boolean;
	isSource: boolean;
	stockType?: StockType;
}

export interface ComplexReplaceProductsInterface {
	productsFrom?: ComplexProductInterface[];
	productsTo?: ComplexProductInterface[];
}

export interface ComplexReplaceImageInterface {
	link: string;
	description: string;
}

export interface ComplexReplaceInterface {
	id: number;
	name: string;
	description: string;
	userId: number;
	products: ComplexReplaceProductsInterface;
	images: ComplexReplaceImageInterface[];
}
