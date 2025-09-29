import { StockType } from './stock/stock-type.enum';

export interface ProductStockInterface {
	id: number;
	oem: string;
	brand: string;
	name: string;
	stockType?: StockType;
}
