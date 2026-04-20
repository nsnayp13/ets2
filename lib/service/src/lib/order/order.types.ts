import { IDNumber } from '../base-types';

export type OrderID = IDNumber;

/**
 * Рекомендуемый верхний предел строк для широких выборок списка заказов (админка).
 * Передайте в {@link OrderFilterType.limit}; без `limit` выборка не режется (батч-даталоадеры и т.п.).
 */
export const ORDER_ADMIN_LIST_DEFAULT_LIMIT = 500;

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
	/**
	 * Нижняя граница по `OrderEntity.dateCreate` (как в `ClientHistoryRepository`: inclusive `$gte`).
	 * Границы суток / TZ задаёт вызывающий (обычно UTC-инстанты).
	 */
	dateFrom?: Date;
	/**
	 * Верхняя граница по `OrderEntity.dateCreate` (inclusive `$lte`).
	 */
	dateTo?: Date;
	/** Подстрока по `company.name` без учёта регистра (`ILIKE`), цепочка account → clientAccount → client → company. */
	clientSearch?: string;
	/** Явный лимит строк; если не задан — без `LIMIT` (совместимость с даталоадерами по accountIds). */
	limit?: number;
};

/** Строка черновика для админ-мутации создания заказа (цена уже с фронта с наценкой/скидкой). */
export type AdminOrderDraftLineType = {
	offerId: number;
	qty: number;
	price: number;
};
