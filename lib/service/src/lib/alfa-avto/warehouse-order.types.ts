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
export interface WarehouseHourlyStats {
	hour: number;
	qty: number;
	inputQty: number;
	outputQty: number;
}

export interface WarehouseDailyStats {
	total: {
		qty: number;
		inputQty: number;
		outputQty: number;
	};
	byHour: WarehouseHourlyStats[];
}

export interface WarehouseOrderReport {
	day: string;
	warehouseName: string;
	stat: WarehouseDailyStats;
}

// Типы для параметров запроса
export interface WarehouseOrderFilter {
	startDate: string;
	endDate: string;
	warehouseIds?: string[];
}
