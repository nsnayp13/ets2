/**
 * Конфигурация стадий сделок в Bitrix24
 *
 * @description Определяет активные стадии для различных воронок.
 * Используется для определения того, считается ли сделка активной.
 */

/**
 * ID воронок (категорий) сделок в Bitrix24
 */
export enum BitrixDealCategory {
	/** Основная воронка продаж */
	MAIN_SALES = 9,
	/** Воронка постоянных клиентов */
	LOYAL_CLIENTS = 12,
	/** Воронка сделок (заказы из 1С) */
	ORDERS = 18,
	/** Воронка перемещений товаров (dash_ora_product_move) */
	MOVES = 24,
	/** Воронка ПДЗ (dash_pdz) */
	PDZ = 28,
	/** Воронка заявок на возврат */
	REFUND_REQUESTS = 30,
}

/**
 * Fallback ID стадий для воронки 9
 * Используется если не удалось получить стадии из Битрикса динамически
 */
export enum BitrixDealStageId {
	/** Новая сделка */
	NEW = 'C9:NEW',
	/** Контакт */
	CONTACT = 'C9:PREPARATION',
	/** Клиент */
	CLIENT = 'C9:PREPAYMENT_INVOICE',
	/** Принятие решения */
	DECISION = 'C9:EXECUTING',
	/** Ожидание оплаты */
	AWAITING_PAYMENT = 'C9:FINAL_INVOICE',
}

/**
 * Маппинг названий стадий для поиска в Битриксе
 * Ключ - название стадии в Битриксе, значение - enum стадии
 */
export const BITRIX_DEAL_STAGE_NAME_MAPPING: Record<string, BitrixDealStageId> = {
	'Новая сделка': BitrixDealStageId.NEW,
	Контакт: BitrixDealStageId.CONTACT,
	Клиент: BitrixDealStageId.CLIENT,
	'Принятие решения': BitrixDealStageId.DECISION,
	'Ожидание оплаты': BitrixDealStageId.AWAITING_PAYMENT,
};

/**
 * Названия активных стадий для поиска в Битриксе
 */
export const ACTIVE_DEAL_STAGE_NAMES = Object.keys(BITRIX_DEAL_STAGE_NAME_MAPPING);

/**
 * Fallback ID активных стадий (если не удалось найти по названиям)
 */
export const FALLBACK_ACTIVE_STAGE_IDS = Object.values(BitrixDealStageId);

/**
 * Стадия для новой сделки (по умолчанию)
 */
export const DEFAULT_NEW_DEAL_STAGE = BitrixDealStageId.NEW;

/**
 * Название сделки для звонков без связей
 */
export const UNLINKED_CALL_DEAL_TITLE = 'Звонок';
