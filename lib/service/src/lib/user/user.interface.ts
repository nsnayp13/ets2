import { CreateType, IDNumber, UpdateType } from '../base-types';
import type { UserExtFieldsType } from '../user-ext/user-ext.interface';
import type { PartnerFields } from '../department/partner.interface';
import type { DepartmentFields } from '../entity/department.interface';

export type UserID = IDNumber;

export type UserFieldsType = {
	id: UserID;
	name: string;
	secondName: string;
	lastName: string;
	active: boolean;
	departmentId: number;
	customerId: number;
	partnerId: number;
	email: string;
	phoneWork: string;
	showInListManager: boolean;
	showInMonitor: boolean;
	userExts: UserExtFieldsType[];
	partner: PartnerFields;
	department: DepartmentFields;
};

export type UserUpdateType = UpdateType<UserFieldsType>;
export type UserCreateType = CreateType<UserFieldsType>;
