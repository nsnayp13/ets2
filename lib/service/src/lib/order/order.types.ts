import { IDNumber } from '../base-types';

export type OrderID = IDNumber;

/**
 * Тип для создания Order
 * Используется в Service и имплементируется в GraphQL Input
 */
export type OrderCreateType = {
	name?: string | null;
	// TODO: Добавьте поля для создания
};

/**
 * Тип для обновления Order
 * Используется в Service и имплементируется в GraphQL Input
 */
export type OrderUpdateType = Partial<OrderCreateType> & { id: OrderID };

/**
 * Тип для фильтрации Order
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type OrderFilterType = {
	ids?: OrderID[];
	// Фильтрация по аккаунтам (customer_id)
	accountIds?: number[];
	// Фильтрация по компаниям (через account -> clientAccount -> client -> company)
	companyIds?: number[];
	// Фильтрация по клиентам (через account -> clientAccount -> client)
	clientIds?: number[];
};
