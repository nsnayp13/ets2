import { UserID } from '../user/user.interface';

export type TaskID = string;

/**
 * Тип для создания Task
 * Используется в Service и имплементируется в GraphQL Input
 */
export type TaskCreateType = {
	userId: UserID;
	ownerId?: UserID | null;
	entityTypeId?: number | null;
	entityId?: string | null;
	title: string;
	shortDescription?: string | null;
	content?: string | null;
	typeId: number;
	dateStart: Date;
	dateDeadline?: Date | null;
	dateClose?: Date | null;
	dateWaitEnd: Date;
	groupId?: string | null;
	priorityId?: number | null;
	forEveryClient?: boolean | null;
	type?: string | null;
};

/**
 * Тип для обновления Task
 * Используется в Service и имплементируется в GraphQL Input
 */
export type TaskUpdateType = Partial<TaskCreateType> & { id: TaskID };

/**
 * Тип для фильтрации Task
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type TaskFilterType = {
	ids?: TaskID[];
	userIds?: UserID[];
	ownerIds?: UserID[];
	entityTypeIds?: number[];
	entityIds?: string[];
	typeIds?: number[];
	priorityIds?: number[];
	dateStart?: Date;
	dateDeadline?: Date;
	dateClose?: Date;
	/** true = только закрытые (dateClose не null), false = только открытые (dateClose null). Не передано = все. */
	closed?: boolean;
	/** true = только задачи где type (string) is null */
	typeNull?: boolean;
	period?: [Date, Date];
};
