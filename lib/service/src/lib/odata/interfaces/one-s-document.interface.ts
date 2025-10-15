/**
 * Событие изменения документа из 1С
 */
export interface OneSDocumentEventInterface {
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

	/**
	 * Дата события (пока можно текущий момент)
	 */
	date: string;
}

/**
 * Payload события из 1С
 */
export interface OneSDocumentPayloadInterface {
	domain: string;
	type: string;
	payload: {
		params: {
			items: Array<{
				entityName: string;
				entityKey: Record<string, string>;
			}>;
		};
	};
}
