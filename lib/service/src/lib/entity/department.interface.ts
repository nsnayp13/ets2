import { CreateType, IDNumber, UpdateType } from '../base-types';

export type DepartmentID = IDNumber;

export type DepartmentFields = {
	id: DepartmentID;
	title: string | null;
};

export type DepartmentCreateType = CreateType<DepartmentFields>;
export type DepartmentUpdateType = UpdateType<DepartmentFields>;
