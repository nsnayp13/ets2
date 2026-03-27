export interface StatObjectInterface {
	month1: number;
	month2: number;
	month3: number;
	month4: number;
	month5: number;
	month6: number;
}

export interface StatRealIdsObjectInterface {
	month1: number[];
	month2: number[];
	month3: number[];
	month4: number[];
	month5: number[];
	month6: number[];
}

export interface LoyaltyReportStatInterface {
	id: string;
	loayltyProductId: string;
	department_id: number;
	rest: number;
	qtyReserve: number;
	qtyTransit: number;
	qtyReserveTransit: number;
	name: string;
	param: string;
	stat: StatObjectInterface;
	statRealIds: StatRealIdsObjectInterface;
	article: string;
	brand: string;
	selfmade: boolean;
	enabled: boolean;
	price: number;
	priceWirksam?: number;
}

export interface LoyaltyProductParamInterface {
	id: string;
	name: string;
	param?: string;
}

export interface CompanyInterface {
	id?: number;
	name?: string;
	responsibleId?: number;
	departmentId?: number;
}

export interface OrderInterface {
	dateCreate: Date;
	id: number;
	sumWirksam: number;
}

export interface LoyaltyOrderStatInterface {
	id: number;
	price: number;
	qty: number;
	loyaltyProductParam: LoyaltyProductParamInterface;
	company: CompanyInterface;
	order: OrderInterface;
	type: number;
}

/** Плоская строка отчёта заказов лояльности для GraphQL Output + ResolveField. */
export interface LoyaltyOrderStatFlatInterface {
	id: number;
	price: number;
	currentPrice: number;
	qty: number;
	type: number;
	companyId: number | null;
	responsibleId: number | null;
	departmentId: number | null;
	orderId: number;
	orderDateCreate: Date;
	orderSumWirksam: number;
	basketProgramMinSum: number | null;
	loyaltyProductParamId: string;
}
