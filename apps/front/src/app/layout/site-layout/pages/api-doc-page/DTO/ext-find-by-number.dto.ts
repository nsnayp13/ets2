/**
 * POST https://siteapi.etsgroup.ru/offers/extFindByNumber
 *
 * Ищет артикул в базе, возвращает массив найденных производителей.
 * query очищается от спецсимволов и приводится к UPPER_CASE на сервере.
 */
export interface ExtFindByNumberParamsDto {
	/** Артикул для поиска */
	query: string;
}

/** Один элемент результата поиска */
export interface ExtFindByNumberItemDto {
	/** Артикул */
	oem: string;
	/** Код бренда */
	brand: string;
	/**
	 * Одноразовый ключ (md5-хэш).
	 * Живёт 30 минут в Memcached.
	 * Передать в extGetOffers → params.key
	 */
	key: string;
	/** Название детали */
	title: string;
}

/** Ответ сервера — массив найденных позиций */
export type ExtFindByNumberResponseDto = ExtFindByNumberItemDto[];
