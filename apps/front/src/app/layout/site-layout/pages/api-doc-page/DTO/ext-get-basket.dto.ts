import { OfferItemApi1_3Dto } from './ext-get-offers.dto';

/**
 * POST https://siteapi.etsgroup.ru/basket/extGetBasket
 *
 * Возвращает содержимое API-корзины клиента (корзина с именем 'api').
 * Не принимает параметров (params: null).
 */
export type ExtGetBasketParamsDto = null;

/** Позиция в корзине */
export interface BasketItemDto {
	/**
	 * Зашифрованный ключ позиции (base64).
	 * Использовать в extRemoveBasketItem / extChangeQty.
	 */
	basketItemKey: string;
	/** Актуальное количество (с учётом остатков) */
	qty: number;
	/** Актуальная цена */
	price: number;
	/** Доступна ли позиция для заказа */
	available: boolean;
	/** Дата добавления в корзину */
	dc: string;
	/** Полная информация о предложении */
	offer: OfferItemApi1_3Dto;
}

/** Ответ сервера */
export interface ExtGetBasketResponseDto {
	items: BasketItemDto[];
}
