import { CreateType, IDNumber, UpdateType } from '../base-types';
import type { UserExtFieldsType } from '../user-ext/user-ext.interface';
import type { PartnerFields } from '../department/partner.interface';
import type { DepartmentFields } from '../entity/department.interface';

export type UserID = IDNumber;

export type UserFieldsType = {
	id: UserID;
	name: string | null;
	secondName: string | null;
	lastName: string | null;
	active: boolean;
	departmentId: number | null;
	customerId: number | null;
	partnerId: number | null;
	email: string | null;
	phoneWork: string | null;
	showInListManager: boolean;
	showInMonitor: boolean;
	userExts: UserExtFieldsType[];
	partner: PartnerFields | null;
	department: DepartmentFields | null;
};

export type UserUpdateType = UpdateType<UserFieldsType>;
export type UserCreateType = CreateType<UserFieldsType>;
