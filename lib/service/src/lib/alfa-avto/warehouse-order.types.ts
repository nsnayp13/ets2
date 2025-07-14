// Типы для работы с API приходных и расходных ордеров Альфа-Авто

export interface OdataResponse<T> {
	'odata.metadata': string;
	value: T[];
}

export interface WarehouseProduct {
	Номенклатура_Key: string;
	Количество: number;
}

export interface WarehouseCompany {
	Description: string;
}

export interface BaseWarehouseOrder {
	Number: string;
	Товары: WarehouseProduct[];
	Date: string;
	ДокументОснование: string;
	СкладКомпании: WarehouseCompany;
}

export type InputWarehouseOrder = BaseWarehouseOrder;

export type OutputWarehouseOrder = BaseWarehouseOrder;

// Типы для агрегированных данных
export interface WarehouseDailyStats {
	total: {
		qty: number;
		inputQty: number;
		outputQty: number;
		weight: number;
		inputWeight: number;
		outputWeight: number;
		qtyWeight: number;
		inputQtyWeight: number;
		outputQtyWeight: number;
		avgWeight: number;
	};
}

export interface WarehouseOrderReportFlat {
	groupValue: string | null;
	warehouseName: string;
	qty: number;
	inputQty: number;
	outputQty: number;
	weight: number;
	inputWeight: number;
	outputWeight: number;
	qtyWeight: number;
	inputQtyWeight: number;
	outputQtyWeight: number;
	avgWeight: number;
	docsQty: number;
	docsInputQty: number;
	docsOutputQty: number;
}

// Типы для параметров запроса
export type WarehouseOrderGroupBy = 'day' | 'month' | null;

export interface WarehouseOrderFilter {
	startDate: string;
	endDate: string;
	warehouseIds?: string[];
	groupBy?: WarehouseOrderGroupBy;
}
