import { StockType } from '../product/stock/stock-type.enum';

export interface AlternativeInterface {
	id: number;
	oem: string;
	brand: string;
	name: string;
	qty: number;
	stockType?: StockType;
}
