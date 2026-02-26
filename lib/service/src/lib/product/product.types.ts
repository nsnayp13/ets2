/**
 * TypeScript типы для Product сущности
 * Используются для типизации между lib/service и GraphQL слоем
 */

export type CreateProductType = {
	oem: string;
	brandId: number;
	name?: string;
	groupId?: number;
	weight?: string;
	typeId?: number;
	crossGroupId?: number;
};

export type UpdateProductType = {
	id: number;
	oem?: string;
	brandId?: number;
	name?: string;
	groupId?: number;
	weight?: string;
	typeId?: number;
	crossGroupId?: number;
};

export type ProductFilterType = {
	ids?: number[];
	oem?: string;
	oemSearch?: string;
	nameSearch?: string;
	brand?: string;
	brandIds?: number[];
	typeIds?: number[];
	groupIds?: number[];
	crossGroupIds?: number[];
};
