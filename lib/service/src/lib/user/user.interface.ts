import { IDNumber } from '../base-types';

export type UserID = IDNumber;

export type UserCreateType = {
	name?: string | null;
	name1c?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	active?: boolean;
	sectionId?: number | null;
	accountId?: number | null;
	departmentId?: number | null;
	email?: string | null;
	phoneWork?: string | null;
	showInListManager?: boolean;
	showInMonitor?: boolean;
	showInContacts?: boolean;
	isFake?: boolean;
	bitrixId?: number | null;
	position?: string | null;
	userExts?: {
		id?: number;
		providerId: number;
		ext: string;
	}[];
	roles?: number[];
	accessDepartments?: number[];
	photoFileId?: number | null;
	phonesLinked?: number[] | null;
};

export type UserUpdateType = Partial<UserCreateType> & { id: UserID };

export type UserFilterType = {
	active?: boolean;
	isFake?: boolean;
	ids?: UserID[];
	roleIds?: number[];
	departmentIds?: number[];
	sectionsIds?: number[];
	bitrixId?: number;
	email?: string;
	showInContacts?: boolean;
	/** true — только руководители (userHead секции), false — только не руководители, null/undefined — не учитывать */
	isHead?: boolean | null;
};
