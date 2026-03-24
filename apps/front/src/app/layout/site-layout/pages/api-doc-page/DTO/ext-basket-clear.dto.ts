/**
 * POST https://siteapi.etsgroup.ru/basket/extBasketClear
 *
 * Полностью очищает API-корзину клиента.
 * Не принимает параметров (params: null).
 */
export type ExtBasketClearParamsDto = null;

/** Ответ сервера */
export type ExtBasketClearResponseDto = [true];
