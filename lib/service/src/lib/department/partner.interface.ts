import { CreateType, IDNumber, UpdateType } from '../base-types';

export type PartnerID = IDNumber;

export type PartnerFields = {
	id: PartnerID;
	title?: string;
	address?: string;
	workTime?: string;
	telephone?: string;
	email?: string;
	map?: string;
	timezone?: number;
	warehouseCode?: string;
	shortName?: string;
	linkYaMap?: string;
	linkYaNavi?: string;
};

export type PartnerCreateType = CreateType<PartnerFields>;
export type PartnerUpdateType = UpdateType<PartnerFields>;
