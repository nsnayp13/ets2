import { IDNumber } from '../base-types';

export type PriceTypeID = IDNumber;

export type PriceTypeFields = {
	id: PriceTypeID;
	name?: string;
};
