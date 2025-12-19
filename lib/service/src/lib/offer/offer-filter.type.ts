/**
 * @description Поиск по `OfferEntity`
 * */
export type OfferFilterType = {
	//customerId: number,
	ids?: number[];
	crossGroupIdOld?: number;
	productIds?: number[];

	/** @description Если используется кросс группа, то товары из `excludeProductIds` исключаются из выборки. Нужно например чтобы вытащить если ли аналоги в наличии  */
	excludeProductIds?: number[];
	/** @description Если используется кросс группа, то товары из `productIds` исключаются из выборки. Нужно например чтобы вытащить если ли аналоги в наличии  */
	crossGroupId?: number;
	priceListIds?: number[];
	brandIds?: number[];
	/** @description Подразделения на которых находится товар  */
	departmentIds?: number[];
	/** @description Подразделения куда едет товар. Работает в связке с `productInStock` - например выбрать все товары которые в МСК продаются под срок 0 дней (для случаев типа Питера)  */
	departmentToId?: number;
	priceListActive?: boolean;

	/** @description Признак в продаже -`offer.isActual=true` `offer.rest>0` `priceList.status = Wk`;   */
	inSale?: boolean;

	/** @description Товар под срок 0 дней на подразделении из `departmentToIds`. Не учитывает наличие. За наличие и актуальный товар отвечает `inSale`   */
	inStock?: true;
	/** @description Товар под срок больше 0 дней на подразделении из `departmentToIds`. Не учитывает наличие. За наличие и актуальный товар отвечает `inSale`   */
	inPartner?: true;

	/** @description Фильтрация по ID корзин */
	basketIds?: number[];

	/** @description Фильтр по типам прайс-листов (например, [1, 2] для типов 1 и 2) */
	priceListTypeIds?: number[];

	/** @description Если true, фильтрует только offers с isShared = true (для ограниченных клиентов) */
	onlyLimitedOffers?: boolean;
};

export type OfferClientResponse = {
	id: number;
	productId: number;
	brand: string;
	oem: string;
	name: string;
	price: {
		actual: number;
		old: number;
	};

	rest: number;
	multQty: number;
};
export type OfferUserResponse = OfferClientResponse & {
	priceId: number;
};
