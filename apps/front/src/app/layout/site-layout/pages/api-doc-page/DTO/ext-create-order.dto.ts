/**
 * POST https://siteapi.etsgroup.ru/basket/extCreateOrder
 *
 * Создаёт заказ из всех позиций API-корзины клиента (корзина с именем 'api').
 *
 * Перед созданием заказа актуализирует цены и остатки.
 * Если хотя бы одна позиция недоступна — возвращает ошибку, заказ не создаётся.
 * Если задана минимальная сумма заказа для клиента и итог меньше — ошибка.
 *
 * После успешного оформления отправляет email менеджеру и клиенту.
 */
export interface ExtCreateOrderParamsDto {
	/** Комментарий к заказу */
	comment: string;
}

/** Успешный ответ (v1.3) */
export type ExtCreateOrderResponseDto = [true];

/** Ответ при ошибке */
export interface ExtCreateOrderErrorDto {
	error: true;
	/** 400 — позиция недоступна или сумма заказа ниже минимальной */
	errorCode: 400;
	/** Описание ошибки (присутствует только при нарушении минимальной суммы) */
	description?: string;
}
