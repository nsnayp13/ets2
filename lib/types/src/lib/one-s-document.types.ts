/**
 * Базовый тип документа из 1С
 * Используется как контракт для DTO классов
 * DTO должны implements этот интерфейс для обеспечения консистентности
 */
export interface OneSDocumentType {
	/**
	 * Название сущности из 1С (например: "Номенклатура", "Контрагент", "Склад" и т.д.)
	 */
	entityName: string;

	/**
	 * Ключи сущности из 1С
	 * Для документов и справочников: { key: "GUID" } - где key это GUID документа/справочника
	 * Для регистров: { "Номенклатура_Key": "GUID1", "СкладКомпании_Key": "GUID2", ... } - где названия ключей приходят из payload 1С, а значения - GUID
	 */
	entityKey: Record<string, string>;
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
