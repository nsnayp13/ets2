import { CreateType, IDNumber, UpdateType } from '../base-types';

export type CompanyID = IDNumber;

export type CompanyFields = {
	id: CompanyID;
	dateCreate: Date;
	name?: string;
	active: boolean;
	code1c?: string;
};

export type CompanyCreateType = CreateType<CompanyFields>;
export type CompanyUpdateType = UpdateType<CompanyFields>;

export interface CompanyFilterInterface {
	ids?: number[];
	departmentIds?: number[];
	clientIds?: number[];
}
