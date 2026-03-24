/**
 * POST https://siteapi.etsgroup.ru/basket/extChangeQty
 *
 * Изменяет количество позиции в API-корзине клиента.
 */
export interface ExtChangeQtyParamsDto {
	/**
	 * Зашифрованный ключ позиции корзины (base64).
	 * Берётся из поля `basketItemKey` ответов extAddToBasket или extGetBasket.
	 */
	basketItemKey: string;
	/** Новое количество */
	qty: number;
}

/** Ответ сервера */
export type ExtChangeQtyResponseDto = [true];
