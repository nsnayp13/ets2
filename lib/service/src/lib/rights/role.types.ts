import { IDNumber } from '../base-types';

export type RoleID = IDNumber;

export type RoleFilterType = {
	ids?: RoleID[];
	moduleId?: number;
};
