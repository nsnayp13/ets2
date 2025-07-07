/**
 * Утилиты для работы с датами
 */

/**
 * Удаляет временную зону из даты
 * @param date - дата с временной зоной
 * @returns дата без временной зоны
 */
export function removeTZ(date: Date): Date {
	return new Date(date.getTime() - date.getTimezoneOffset() * 60000);
}

/**
 * Форматирует дату в строку для базы данных
 * @param date - дата для форматирования
 * @returns отформатированная строка даты
 */
export function formatDateForDB(date: Date): string {
	return date.toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * Парсит строку даты из формата провайдера
 * @param dateString - строка даты в формате провайдера
 * @returns объект Date
 */
export function parseProviderDate(dateString: string): Date {
	// Формат: 20241201T143022Z
	const match = dateString.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/);
	if (match) {
		const [, year, month, day, hour, minute, second] = match;
		return new Date(`${year}-${month}-${day} ${hour}:${minute}:${second}`);
	}
	throw new Error(`Неверный формат даты: ${dateString}`);
}
