import { IDNumber } from '../../base-types';

export type PartnerPeriodMapID = IDNumber;

export type PartnerPeriodMapFilterType = {
	ids?: PartnerPeriodMapID[];
	periodTypeId?: number;
	fromId?: number;
	toId?: number;
	fromIds?: number[];
	toIds?: number[];
};

export type PartnerPeriodMapSaveDirectionsType = {
	periodTypeId: number;
	fromId: number;
	directions: Array<{
		toId: number;
		days: number;
	}>;
};
