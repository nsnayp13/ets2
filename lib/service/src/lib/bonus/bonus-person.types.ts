export type BonusPersonID = string;

export type BonusPersonFilterType = {
	ids?: BonusPersonID[];
	contactPersonIds?: number[];
	phoneIds?: number[];
	approved?: boolean;
};

/**
 * Тип для создания связанного BrandRate при создании BonusPerson
 */
export type BonusPersonBrandRateCreateType = {
	id?: string;
	brandId: number;
	rate: number;
};

export type BonusPersonBrandRateUpdateType = {
	id: string;
	rate?: number;
};

export type BonusPersonDepartmentUpdateType = {
	id: string;
	departmentId?: number;
};

export type BonusPersonCreateType = {
	contactPersonId: number;
	phoneId: number;
	approved?: boolean;
	brandRates?: BonusPersonBrandRateCreateType[];
	departmentIds?: number[];
};

export type BonusPersonUpdateType = Partial<BonusPersonCreateType> & { id: BonusPersonID };
