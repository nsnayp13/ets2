import { IDNumber } from '../base-types';

export type LoyaltyID = IDNumber;

export type LoyaltyFilterType = {
	ids?: LoyaltyID[];
	companyIds?: number[];
	enabled?: boolean;
};

export type LoyaltyBrandRateCreateType = {
	id?: string;
	brandId: number;
	rate: number;
};

export type LoyaltyCreateType = {
	companyId: number;
	enabled: boolean;
	brandRates?: LoyaltyBrandRateCreateType[];
};

export type LoyaltyUpdateType = Partial<LoyaltyCreateType> & { id: LoyaltyID };
