/**
 * Утилиты для работы с датами
 */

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
		// ВАЖНО: формируем строку в формате UTC
		return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
	}
	throw new Error(`Неверный формат даты: ${dateString}`);
}

/**
 * Добавляет указанное количество часов к дате
 * @param date - исходная дата
 * @param hours - количество часов для добавления (может быть отрицательным)
 * @returns новая дата
 */
export function addHours(date: Date, hours: number): Date {
	const result = new Date(date);
	result.setHours(result.getHours() + hours);
	return result;
}

/**
 * Вычисляет разность между двумя датами в минутах
 * @param date1 - первая дата
 * @param date2 - вторая дата
 * @returns разность в минутах
 */
export function diffInMinutes(date1: Date, date2: Date): number {
	const diffMs = Math.abs(date1.getTime() - date2.getTime());
	return Math.floor(diffMs / (1000 * 60));
}

/**
 * Устанавливает время даты на начало дня (00:00:00.000)
 * @param date - исходная дата
 * @returns дата с началом дня
 */
export function startOfDay(date: Date): Date {
	const result = new Date(date);
	result.setHours(0, 0, 0, 0);
	return result;
}

/**
 * Устанавливает время даты на конец дня (23:59:59.999)
 * @param date - исходная дата
 * @returns дата с концом дня
 */
export function endOfDay(date: Date): Date {
	const result = new Date(date);
	result.setHours(23, 59, 59, 999);
	return result;
}

// TODO - на серваке -3  там utc на локалке -6 у нас msk. А в бд нет зоны, поэтому сначала парситв utc а потом приводит к зоне машины
/**
 * Преобразует дату так, чтобы часы, минуты и секунды остались прежними,
 * но дата интерпретировалась как московское время (UTC+3).
 * Например, если в базе хранится '2025-07-17 12:58:42' (timestamp without time zone),
 * то new Date('2025-07-17 12:58:42') в JS будет считаться локальным временем сервера (например, UTC).
 * Эта функция создаёт новый объект Date, который будет показывать те же часы (12:58:42),
 * но уже как московское время (UTC+3), если вывести через toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }).
 *
 * Важно: не меняет сами часы, только "переводит" их в московскую таймзону для корректного сравнения.
 *
 * @param date - исходная дата (обычно из БД, timestamp without time zone)
 * @returns новый объект Date, интерпретируемый как московское время
 */
export function asMoscowDate(date: Date): Date {
	return new Date(
		Date.UTC(
			date.getFullYear(),
			date.getMonth(),
			date.getDate(),
			date.getHours() - 3,
			date.getMinutes(),
			date.getSeconds(),
			date.getMilliseconds(),
		),
	);
}

/**
 * Основная функция сохранения даты в московском времени для without timezone
 * Преобразует дату в московское время (UTC+3) и убирает часовой пояс
 * @param date - исходная дата
 * @returns дата в московском времени
 *
 */
export function asMskUtc(date: Date): Date {
	// Получаем текущее время в UTC
	const utcTime = date.getTime();

	// Добавляем 3 часа для московского времени (UTC+3)
	const moscowTime = utcTime + 3 * 60 * 60 * 1000;

	// Создаем новую дату без часового пояса
	return new Date(moscowTime);
}
