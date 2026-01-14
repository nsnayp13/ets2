import { UserID } from '../user/user.interface';
import { ClientID } from './client.interface';

export type MeetingID = number;

/**
 * Тип для создания Meeting
 * Используется в Service и имплементируется в GraphQL Input
 */
export type MeetingCreateType = {
	clientId: ClientID;
	addressId: string;
	userId: UserID;
	text1?: string | null;
	text2?: string | null;
	text3?: string | null;
	date: string;
	description?: string | null;
	dateCreate: Date;
	potential?: number | null;
	wirksam?: number | null;
	aggregateId?: number | null;
	aggregate?: number | null;
	fileIds?: number[] | null;
};

/**
 * Тип для обновления Meeting
 * Используется в Service и имплементируется в GraphQL Input
 */
export type MeetingUpdateType = Partial<MeetingCreateType> & { id: MeetingID };

/**
 * Тип для фильтрации Meeting
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type MeetingFilterType = {
	ids?: MeetingID[];
	clientIds?: ClientID[];
	addressIds?: string[];
	userIds?: UserID[];
	date?: string;
	period?: [Date, Date];
	fileIds?: number[];
};
