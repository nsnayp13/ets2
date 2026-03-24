/**
 * POST https://siteapi.etsgroup.ru/offers/extGetOffers
 *
 * Возвращает список предложений по ключу из extFindByNumber.
 * Ключ одноразовый и живёт 30 минут.
 */
export interface ExtGetOffersParamsDto {
	/**
	 * Одноразовый ключ из поля `key` ответа extFindByNumber.
	 * После использования ключ удаляется из кэша.
	 */
	key: string;
}

/** Информация о прайс-листе (поставщике) */
export interface OfferPricelistDto {
	/** Название прайс-листа / поставщика */
	title: string;
	/**
	 * Вероятность доставки (delivery probability id).
	 * Числовой идентификатор надёжности поставщика.
	 */
	prob: number;
}

/** Одно предложение (v1.3) */
export interface OfferItemApi1_3Dto {
	/**
	 * Зашифрованный одноразовый ключ предложения (base64).
	 * Содержит offerId + hitId. Передать в extAddToBasket → params.offerKey.
	 */
	offerKey: string;
	/** Артикул */
	oem: string;
	/** Код бренда */
	brand: string;
	/** Цена с учётом скидки клиента */
	price: number;
	/** Остаток: число или строка '>10' */
	rest: number | '>10';
	/** Название детали */
	title: string;
	/**
	 * Кратность продажи.
	 * null — нет ограничений.
	 */
	mult_qty_sale: number | null;
	/**
	 * Срок доставки в днях.
	 * 0 — товар есть на складе.
	 */
	srok: number;
	pricelist: OfferPricelistDto;
}

/** Ответ сервера — массив предложений */
export type ExtGetOffersResponseDto = OfferItemApi1_3Dto[];

/** Ответ при ошибке */
export interface ExtGetOffersErrorDto {
	error: true;
	/** 502 — лимит запросов исчерпан; 400 — нет предложений */
	code: 400 | 502;
}
