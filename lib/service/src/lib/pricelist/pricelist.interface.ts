export interface BasePricelistInterface {
	id: number;
	dateCreate?: string;
	status: string;
	currencyId: string;
	deliveryDays?: number;
	coef: number | null;
	name: string;
	priceCode1c?: string;
	updateDays?: number;
	trusted?: boolean;
	partnerId: number;
	type: number;
	deliveryProb?: number;
	deliveryProbId?: number;
	minSum?: string;
	multiplicitySaleTemplateId: number;
}

export interface CreatePricelistInterface {
	name: string;
	coef: number;
	deliveryDays: number;
	partnerId: number;
	updateDays?: number;
	status?: string;
}

export interface UpdatePricelistInterface extends Partial<BasePricelistInterface> {
	id: number; // ID прайс-листа для обновления
}
