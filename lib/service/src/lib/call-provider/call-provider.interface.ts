import { IDNumber } from '../base-types';

export type CallProviderID = IDNumber;

export type CallProviderFields = {
	id: CallProviderID;
	name?: string;
};
