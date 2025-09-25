import { StockType } from '../product/stock/stock-type.enum';

export interface KitWithQntInterface {
	id: number;
	oem: string;
	brand: string;
	name: string;
	qty: number;
	stockType?: StockType;
}

export interface KitInterface {
	id: number;
	oem: string;
	brand: string;
	name: string;
	groupId: number;
	stockType?: StockType;
	items?: KitWithQntInterface[];
}
