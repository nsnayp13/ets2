/**
 * Параметр продукта лояльности при создании/обновлении (без изображений).
 */
export interface LoyaltyProductParamItem {
	productId: number;
	paramValue?: string | null;
}

export interface LoyaltyProductCreateType {
	name: string;
	description?: string;
	price: number;
	enabled?: boolean;
	selfmade?: boolean;
	onOrder?: boolean;
	basketProgram?: boolean;
	basketProgramMinSum?: number;
	typeId?: number;
	max?: number;
	params?: LoyaltyProductParamItem[];
	fileIds?: number[] | null;
}

export interface LoyaltyProductUpdateType extends LoyaltyProductCreateType {
	id: string;
}
