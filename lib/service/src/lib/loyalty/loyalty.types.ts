import { IDNumber } from '../base-types';

export type LoyaltyID = IDNumber;

export type LoyaltyFilterType = {
	ids?: LoyaltyID[];
	companyIds?: number[];
	enabled?: boolean;
};

export type LoyaltyCreateType = {
	companyId: number;
	enabled: boolean;
};

export type LoyaltyUpdateType = Partial<LoyaltyCreateType> & { id: LoyaltyID };
