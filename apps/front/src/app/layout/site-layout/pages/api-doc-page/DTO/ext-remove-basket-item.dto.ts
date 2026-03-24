/**
 * POST https://siteapi.etsgroup.ru/basket/extRemoveBasketItem
 *
 * Удаляет позицию из API-корзины клиента.
 */
export interface ExtRemoveBasketItemParamsDto {
	/**
	 * Зашифрованный ключ позиции корзины (base64).
	 * Берётся из поля `basketItemKey` ответов extAddToBasket или extGetBasket.
	 */
	basketItemKey: string;
}

/** Ответ сервера */
export interface ExtRemoveBasketItemResponseDto {
	result: true;
}
