import { IDString } from '../base-types';
import { UserID, UserFilterType } from '../user/user.interface';
import { ClientID } from '../client/client.interface';

export type CallID = IDString;

/**
 * Тип для создания Call
 * Используется в Service и имплементируется в GraphQL Input
 */
export type CallCreateType = {
	name?: string | null;
	transcribe?: string | null;
	// TODO: Добавьте поля для создания
};

/**
 * Тип для обновления Call
 * Используется в Service и имплементируется в GraphQL Input
 */
export type CallUpdateType = Partial<CallCreateType> & { id: CallID };

/**
 * Тип для фильтрации Call
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type CallFilterType = {
	ids?: CallID[];
	userIds?: UserID[];
	clientIds?: ClientID[];
	clientIdNull?: boolean; // Фильтр для звонков без привязанного клиента
	/** Только звонки с привязкой к клиенту (client IS NOT NULL) */
	clientRequired?: boolean;
	/** Подгрузить связь user для агрегации по менеджеру */
	populateUser?: boolean;
	period?: [Date, Date];
	durationMin?: number;
	/** Минимальная длительность звонка в секундах (альтернатива durationMin) */
	minDuration?: number;
	limit?: number; // Лимит количества результатов
	/** Фильтр по номеру телефона */
	phoneNumber?: string;
	/** Фильтр по пользователям через логику UserRepository.filter; перед запросом разрешается в userIds */
	userFilter?: UserFilterType;
};
