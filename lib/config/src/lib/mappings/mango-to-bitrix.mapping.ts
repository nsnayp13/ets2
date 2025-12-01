/**
 * Типы полей Bitrix24 для маппинга
 */
export enum BitrixFieldType {
	/** Строковое поле */
	STRING = 'STRING',
	/** Числовое поле */
	NUMBER = 'NUMBER',
	/** Поле телефона (массив объектов [{ VALUE: string, VALUE_TYPE: string }]) */
	PHONE_ARRAY = 'PHONE_ARRAY',
}

/**
 * Описание маппинга одного поля
 */
export interface BitrixFieldMapping {
	/** Поле из Mango webhook или функция для получения значения */
	source: string | ((data: Record<string, string>) => string | undefined);
	/** Тип поля Bitrix24 */
	type: BitrixFieldType;
	/** Опциональное значение по умолчанию, если source не вернул значение */
	defaultValue?: string | number | (() => string | number);
}

/**
 * Маппинг полей Mango в поля Bitrix24
 * Ключ - поле Bitrix24, значение - описание маппинга
 */
export type MangoToBitrixMapping = {
	[bitrixField: string]: BitrixFieldMapping;
};

/**
 * Маппинг полей Mango в поля Bitrix24 для создания сделки
 */
export const MANGO_TO_BITRIX_FIELD_MAPPING: MangoToBitrixMapping = {
	// TITLE → callerNumber
	TITLE: {
		source: 'callerNumber',
		type: BitrixFieldType.STRING,
	},

	// ADDRESS_CITY → city
	ADDRESS_CITY: {
		source: 'city',
		type: BitrixFieldType.STRING,
	},

	// PHONE → callerNumber (массив объектов для Bitrix24)
	PHONE: {
		source: 'callerNumber',
		type: BitrixFieldType.PHONE_ARRAY,
	},

	// SOURCE_DESCRIPTION → number
	SOURCE_DESCRIPTION: {
		source: 'number',
		type: BitrixFieldType.STRING,
	},

	// UTM_SOURCE → utmSource
	UTM_SOURCE: {
		source: 'utmSource',
		type: BitrixFieldType.STRING,
	},

	// UTM_MEDIUM → utmMedium
	UTM_MEDIUM: {
		source: 'utmMedium',
		type: BitrixFieldType.STRING,
	},

	// UTM_CAMPAIGN → utmCampaign
	UTM_CAMPAIGN: {
		source: 'utmCampaign',
		type: BitrixFieldType.STRING,
	},

	// UF_CRM_MGO_CC_ENTRY_ID → callId
	UF_CRM_MGO_CC_ENTRY_ID: {
		source: 'callId',
		type: BitrixFieldType.STRING,
	},

	// UF_CRM_MGO_CC_CREATE → dateStart
	UF_CRM_MGO_CC_CREATE: {
		source: 'dateStart',
		type: BitrixFieldType.STRING,
	},

	// UF_CRM_691DCCB563DD2 → recordUrl
	UF_CRM_691DCCB563DD2: {
		source: 'recordUrl',
		type: BitrixFieldType.STRING,
	},

	// CATEGORY_ID → константа 1
	CATEGORY_ID: {
		source: () => '1',
		type: BitrixFieldType.NUMBER,
		defaultValue: 1,
	},

	// UF_CRM_1764079583 → yaCid
	UF_CRM_1764079583: {
		source: 'yaCid',
		type: BitrixFieldType.STRING,
	},

	// UF_CRM_1764079558 → uid
	UF_CRM_1764079558: {
		source: 'uid',
		type: BitrixFieldType.STRING,
	},

	// UF_CRM_1764079846 → url
	UF_CRM_1764079846: {
		source: 'url',
		type: BitrixFieldType.STRING,
	},
};
