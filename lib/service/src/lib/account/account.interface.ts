import { CreateType, IDNumber, UpdateType } from '../base-types';

export type AccountID = IDNumber;

export type AccountFields = {
	id: AccountID;
	dateCreate?: Date;
	email?: string | null;
	phone?: string | null;
	name?: string;
	secondName?: string;
	lastName?: string;
	maxHitCount?: number | null;
	active?: boolean;
	apiEnabled: boolean;
	hideCheap?: boolean;
	hideCheapValue?: number;
	onlyLimitedOffers?: boolean;
	complexEnabled: boolean;
	minOrderSum?: number;
	branchId?: number | null;
	contractorDefaultId?: number | null;
};

export type AccountCreateType = CreateType<AccountFields>;
export type AccountUpdateType = UpdateType<AccountFields>;

export interface AccountFilterInterface {
	ids?: number[];
	companyIds?: number[];
	clientIds?: number[];
	active?: boolean;
	email?: string;
}
