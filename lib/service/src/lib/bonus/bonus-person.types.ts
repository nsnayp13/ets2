export type BonusPersonID = string;

export type BonusPersonFilterType = {
	ids?: BonusPersonID[];
	contactPersonIds?: number[];
	phoneIds?: number[];
	approved?: boolean;
};

export type BonusPersonCreateType = {
	contactPersonId: number;
	phoneId: number;
	approved?: boolean;
};

export type BonusPersonUpdateType = Partial<BonusPersonCreateType> & { id: BonusPersonID };
