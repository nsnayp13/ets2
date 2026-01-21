import { ClientID } from '../client/client.interface';
import { ClientAnalysStatus } from './client-analys.entity';

export type ClientAnalysID = number;

/**
 * Тип для создания ClientAnalys
 * Используется в Service и имплементируется в GraphQL Input
 */
export type ClientAnalysCreateType = {
	clientId: ClientID;
};

/**
 * Тип для обновления ClientAnalys
 * Используется в Service и имплементируется в GraphQL Input
 */
export type ClientAnalysUpdateType = Partial<{
	status: ClientAnalysStatus;
	result: Record<string, unknown> | null;
	scope: number | null;
}> & { id: ClientAnalysID };

/**
 * Тип для фильтрации ClientAnalys
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type ClientAnalysFilterType = {
	ids?: ClientAnalysID[];
	clientIds?: ClientID[];
	status?: ClientAnalysStatus;
};
