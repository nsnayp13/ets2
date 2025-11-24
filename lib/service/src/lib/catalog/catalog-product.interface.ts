import { StockType } from '../product/stock/stock-type.enum';
import { CatalogProductActionType } from './catalog-product-action-type.enum';

export interface CatalogProductImage {
	link: string;
	description?: string;
}

export interface CatalogProductDto {
	id: number;
	catalogProductId: number;
	catalogLevelId: number;
	name: string | null;
	description: string | null;
	positionNumber: string | null;
	productId: string | null;
	productIdInt: string | null;
	productNumber: string | null;
	originalProductId: string | null;
	originalProductNumber: string | null;
	url: string | null;
	qty: string | null;
	isActual: boolean;
	placemarkX: number | null;
	placemarkY: number | null;
	placemarkWidth: number | null;
	placemarkHeight: number | null;
	info: string | null;
	oem: string | null;
	brand: string | null;
	images: CatalogProductImage[];
	stockType?: StockType;
	actionType?: CatalogProductActionType;
}
