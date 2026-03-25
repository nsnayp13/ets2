export interface ExtAddToBasketParamsDto {
	/** Зашифрованный ключ предложения из extGetOffers.offerKey */
	offerKey: string;
	qty: number;
}

export interface ExtAddToBasketResponseDto {
	/** Зашифрованный ключ позиции корзины для extRemoveBasketItem / extChangeQty */
	basketItemKey: string;
}
