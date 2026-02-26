/**
 * Параметр продукта лояльности при создании/обновлении (без изображений).
 */
export interface LoyaltyProductParamItem {
	productId: number;
	paramValue?: string;
}

export interface LoyaltyProductCreateType {
	name: string;
	description?: string;
	price: number;
	enabled?: boolean;
	selfmade?: boolean;
	basketProgram?: boolean;
	basketProgramMinSum?: number;
	typeId?: number;
	max?: number;
	params?: LoyaltyProductParamItem[];
}

export interface LoyaltyProductUpdateType extends LoyaltyProductCreateType {
	id: string;
}
