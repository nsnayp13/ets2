export interface ExtFindByNumberParamsDto {
	query: string;
}

export interface ExtFindByNumberItemDto {
	oem: string;
	brand: string;
	/** Зашифрованный ключ {hitId, productId} для передачи в extGetOffers */
	key: string;
	title: string;
}

export type ExtFindByNumberResponseDto = ExtFindByNumberItemDto[];
