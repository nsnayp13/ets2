/**
 * Общие константы для работы с Bitrix24
 */

/**
 * ID пользователя в Bitrix24, используемый по умолчанию
 * когда у пользователя в БД не указан bitrixId
 */
export const BITRIX_ASSIGNED_BY_FALLBACK_ID = 992;

/** Источник сделки воронки 14: связь по номеру (account/contact → client) */
export const BITRIX_DEAL_SOURCE_FUNNEL14_LINK = 540;

/** Базовый URL формы компании/кастомера для полей сделки воронки 14 */
export const COMPANY_FORM_BASE_URL = 'https://etsgroup.ru/companyForm?fullScreen=true';
