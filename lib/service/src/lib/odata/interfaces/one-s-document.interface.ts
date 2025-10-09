/**
 * Событие изменения документа из 1С
 */
export interface OneSDocumentEventInterface {
	/**
	 * Тип документа из 1С (например: "Номенклатура", "Контрагент", "Склад" и т.д.)
	 */
	documentName: string;

	/**
	 * GUID документа из 1С
	 */
	GUID: string;

	/**
	 * Временная метка события
	 */
	timestamp: Date;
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
				documentName: string;
				GUID: string;
			}>;
		};
	};
}
