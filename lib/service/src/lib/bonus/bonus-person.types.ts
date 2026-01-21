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
	brandId: number;
	rate: number;
};

/**
 * Тип для создания связанного Department при создании BonusPerson
 */
export type BonusPersonDepartmentCreateType = {
	departmentId: number;
};

export type BonusPersonCreateType = {
	contactPersonId: number;
	phoneId: number;
	approved?: boolean;
	brandRates?: BonusPersonBrandRateCreateType[];
	departments?: BonusPersonDepartmentCreateType[];
};

export type BonusPersonUpdateType = Partial<BonusPersonCreateType> & { id: BonusPersonID };
