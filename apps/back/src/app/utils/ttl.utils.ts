/**
 * Утилиты для работы с TTL (Time To Live)
 */

/**
 * Преобразует TTL строку в миллисекунды
 * @param ttl - TTL в формате "15m", "1h", "7d", "3600s"
 * @returns количество миллисекунд
 */
export function parseTtlToMs(ttl: string): number {
	// Парсим TTL (например "7d" или "60m" или "3600s")
	if (ttl.endsWith('d')) {
		return parseInt(ttl) * 24 * 60 * 60 * 1000;
	} else if (ttl.endsWith('h')) {
		return parseInt(ttl) * 60 * 60 * 1000;
	} else if (ttl.endsWith('m')) {
		return parseInt(ttl) * 60 * 1000;
	} else if (ttl.endsWith('s')) {
		return parseInt(ttl) * 1000;
	}
	// Если без суффикса - считаем что это секунды
	return parseInt(ttl) * 1000;
}

/**
 * Преобразует TTL строку в читаемый русский текст
 * @param ttl - TTL в формате "15m", "1h", "7d", "3600s"
 * @returns читаемый текст на русском языке
 */
export function getTtlText(ttl: string): string {
	// Преобразуем TTL в читаемый текст
	if (ttl.endsWith('d')) {
		const days = parseInt(ttl);
		return `${days} ${days === 1 ? 'день' : days < 5 ? 'дня' : 'дней'}`;
	} else if (ttl.endsWith('h')) {
		const hours = parseInt(ttl);
		return `${hours} ${hours === 1 ? 'час' : hours < 5 ? 'часа' : 'часов'}`;
	} else if (ttl.endsWith('m')) {
		const minutes = parseInt(ttl);
		return `${minutes} ${minutes === 1 ? 'минуту' : minutes < 5 ? 'минуты' : 'минут'}`;
	} else if (ttl.endsWith('s')) {
		const seconds = parseInt(ttl);
		return `${seconds} ${seconds === 1 ? 'секунду' : seconds < 5 ? 'секунды' : 'секунд'}`;
	}
	// Если без суффикса - считаем что это секунды
	const seconds = parseInt(ttl);
	return `${seconds} ${seconds === 1 ? 'секунду' : seconds < 5 ? 'секунды' : 'секунд'}`;
}
