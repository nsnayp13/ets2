/**
 * Утилиты для работы с IP адресами
 */

/**
 * Извлекает реальный IP адрес клиента из заголовков HTTP запроса
 * @param headers - Заголовки HTTP запроса
 * @returns Реальный IP адрес или null, если не удалось определить
 */
export function extractRealIp(headers: Record<string, string>): string | null {
	// X-Forwarded-For может содержать цепочку IP: "client, proxy1, proxy2"
	const xForwardedFor = headers['x-forwarded-for'];
	if (xForwardedFor) {
		// Берем первый IP из цепочки (настоящий клиент)
		const firstIp = xForwardedFor.split(',')[0].trim();
		if (isValidIp(firstIp)) {
			return firstIp;
		}
	}

	// X-Real-IP (nginx)
	const xRealIp = headers['x-real-ip'];
	if (xRealIp && isValidIp(xRealIp)) {
		return xRealIp;
	}

	// CF-Connecting-IP (Cloudflare)
	const cfConnectingIp = headers['cf-connecting-ip'];
	if (cfConnectingIp && isValidIp(cfConnectingIp)) {
		return cfConnectingIp;
	}

	// X-Client-IP (Apache)
	const xClientIp = headers['x-client-ip'];
	if (xClientIp && isValidIp(xClientIp)) {
		return xClientIp;
	}

	return null;
}

/**
 * Проверяет валидность IP адреса (IPv4 или IPv6)
 * @param ip - IP адрес для проверки
 * @returns true, если IP валидный, иначе false
 */
export function isValidIp(ip: string): boolean {
	// Простая проверка на валидность IP
	const ipv4Regex =
		/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
	const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
	return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

/**
 * Маскирует IP адрес для логирования (скрывает последний октет)
 * @param ip - IP адрес для маскировки
 * @returns Замаскированный IP адрес
 */
export function maskIp(ip: string): string {
	if (!isValidIp(ip)) {
		return 'invalid-ip';
	}

	// Для IPv4 маскируем последний октет
	if (ip.includes('.')) {
		const parts = ip.split('.');
		if (parts.length === 4) {
			return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
		}
	}

	// Для IPv6 маскируем последние 4 символа
	if (ip.includes(':')) {
		return ip.substring(0, ip.length - 4) + 'xxxx';
	}

	return 'masked-ip';
}
