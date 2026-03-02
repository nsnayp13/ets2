/**
 * Конфигурация исключаемых номеров телефонов
 *
 * @description Номера, для которых НЕ создаются сделки в Битриксе
 * (наши собственные номера - Директ, Реклама, Авито и т.д.)
 */

/**
 * Список наших номеров телефонов (исключаются из обработки)
 */
export const EXCLUDED_PHONE_NUMBERS = [
	'74952152355', // Директ
	'74953748141', // Реклама.Qwep
	'74996382499', // Авито
] as const;

/**
 * Проверяет, является ли номер одним из наших (исключенных)
 */
export function isExcludedPhoneNumber(phoneNumber: string): boolean {
	return EXCLUDED_PHONE_NUMBERS.some(excluded => excluded === phoneNumber);
}

/**
 * Проверяет, является ли номер внутренним (меньше 11 цифр)
 * @param phoneNumber - Номер телефона (может содержать нецифровые символы)
 * @returns true если номер содержит меньше 11 цифр (внутренний звонок)
 */
export function isInternalPhoneNumber(phoneNumber: string): boolean {
	if (!phoneNumber) {
		return false;
	}
	// Извлекаем только цифры из номера
	const digitsOnly = phoneNumber.replace(/\D/g, '');
	// Если цифр меньше 11 - это внутренний звонок
	return digitsOnly.length < 11;
}

/**
 * Номер линии Мегафон — Авито (79250287580).
 * При звонках на этот номер сделка создаётся в воронке 9 (воронка Авито).
 */
export const MEGAFON_FUNNEL9_LINE_NUMBER = '79250287580';

/**
 * Нормализует номер до 11 цифр (7XXXXXXXXXX) для сравнения
 */
function normalizePhoneForCompare(value: string | undefined): string {
	if (!value) return '';
	const digits = value.replace(/\D/g, '');
	if (digits.length === 10 && digits.startsWith('9')) return '7' + digits;
	if (digits.length === 11 && digits.startsWith('7')) return digits;
	return digits;
}

/**
 * Проверяет, является ли номер нашей линии Мегафон — Авито (звонки на этот номер → сделка в воронке 9, воронка Авито).
 * @param phoneEts - Номер линии (telnum из payload Мегафон)
 */
export function isMegafonFunnel9Line(phoneEts: string | undefined): boolean {
	return normalizePhoneForCompare(phoneEts) === MEGAFON_FUNNEL9_LINE_NUMBER;
}
