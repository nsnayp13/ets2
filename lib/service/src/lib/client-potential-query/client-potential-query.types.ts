import { UserID } from '../user/user.interface';

export type ClientPotentialQueryID = number;

/**
 * Тип для создания ClientPotentialQuery
 * Используется в Service и имплементируется в GraphQL Input
 */
export type ClientPotentialQueryCreateType = {
	companyDepartmentId: number;
	value: number;
	userId: UserID;
	accepted?: boolean | null;
	acceptedUserId?: UserID | null;
	acceptedDate?: Date | null;
};

/**
 * Тип для обновления ClientPotentialQuery
 * Используется в Service и имплементируется в GraphQL Input
 */
export type ClientPotentialQueryUpdateType = Partial<ClientPotentialQueryCreateType> & {
	id: ClientPotentialQueryID;
};

/**
 * Тип для фильтрации ClientPotentialQuery
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type ClientPotentialQueryFilterType = {
	ids?: ClientPotentialQueryID[];
	companyDepartmentIds?: number[];
	userIds?: UserID[];
	accepted?: boolean;
	acceptedUserIds?: UserID[];
	dateCreate?: Date;
	acceptedDate?: Date;
	period?: [Date, Date];
	acceptedPeriod?: [Date, Date];
};
