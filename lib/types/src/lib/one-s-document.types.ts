/**
 * Базовый тип документа из 1С
 * Используется как контракт для DTO классов
 * DTO должны implements этот интерфейс для обеспечения консистентности
 */
export interface OneSDocumentType {
	/**
	 * Тип документа из 1С (например: "Номенклатура", "Контрагент", "Склад" и т.д.)
	 */
	documentName: string;

	/**
	 * GUID документа из 1С
	 */
	GUID: string;
}

/**
 * Массив документов из 1С (используется в событии 'ka')
 */
export type OneSDocumentsType = OneSDocumentType[];

/**
 * Payload для джоба обработки документов из 1С
 * Используется в очередях между сервисами
 */
export interface OneSDocumentsPayloadType {
	items: OneSDocumentType[];
}

/**
 * Структура события 'ka' от 1С
 * params.items[] - массив документов
 * DTO должны implements этот интерфейс для обеспечения консистентности
 */
export interface OneSKaEventType {
	params: {
		items: OneSDocumentType[];
	};
}
