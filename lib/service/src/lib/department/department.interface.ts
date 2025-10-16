import { IDNumber } from '../base-types';

export type DepartmentID = IDNumber;

export type DepartmentFields = {
	id: DepartmentID;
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
