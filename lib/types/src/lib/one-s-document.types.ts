/**
 * Базовый тип документа из 1С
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
 */
export interface OneSDocumentsPayloadType {
	items: OneSDocumentType[];
}
