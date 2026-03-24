/**
 * POST https://siteapi.etsgroup.ru/basket/extAddToBasket
 *
 * Добавляет позицию в API-корзину клиента (корзина с именем 'api').
 * Если позиция с таким offer уже есть в корзине — возвращает её существующий ключ.
 *
 * v1.3: принимает offerKey (зашифрованный offerId + hitId).
 */
export interface ExtAddToBasketParamsDto {
	/**
	 * Зашифрованный ключ предложения из поля `offerKey` ответа extGetOffers.
	 * Содержит offerId + hitId.
	 */
	offerKey: string;
	/** Количество */
	qty: number;
}

/** Ответ сервера (v1.3) */
export interface ExtAddToBasketResponseDto {
	/**
	 * Зашифрованный ключ позиции корзины (base64).
	 * Использовать в extRemoveBasketItem / extChangeQty → params.basketItemKey.
	 */
	basketItemKey: string;
}
