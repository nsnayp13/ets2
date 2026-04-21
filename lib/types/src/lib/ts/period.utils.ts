import { Period } from './period.enum';

/**
 * Преобразует период в диапазон дат
 * @param period - период для преобразования
 * @returns кортеж [начальная дата, конечная дата]
 */
export function periodToDate(period: Period): [Date, Date] {
	const now = new Date();
	const start = new Date();

	if (period === Period.LAST_24H) {
		start.setDate(now.getDate() - 1);
	} else if (period === Period.TODAY) {
		start.setHours(0, 0, 0, 0);
	} else if (period === Period.YESTERDAY) {
		start.setDate(now.getDate() - 1);
		start.setHours(0, 0, 0, 0);
		const end = new Date(start);
		end.setHours(23, 59, 59, 999);
		return [start, end];
	} else if (period === Period.LAST_6_MONTHS) {
		start.setMonth(now.getMonth() - 5, 1);
		start.setHours(0, 0, 0, 0);
	} else if (period === Period.THIS_WEEK) {
		const dayOfWeek = now.getDay();
		const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
		start.setDate(now.getDate() - daysToMonday);
		start.setHours(0, 0, 0, 0);
	} else if (period === Period.PREV_WEEK) {
		const dayOfWeek = now.getDay();
		const daysToLastMonday = dayOfWeek === 0 ? 13 : dayOfWeek + 6;
		start.setDate(now.getDate() - daysToLastMonday);
		start.setHours(0, 0, 0, 0);
		now.setDate(start.getDate() + 6);
		now.setHours(23, 59, 59, 999);
	} else if (period === Period.THIS_MONTH) {
		start.setMonth(now.getMonth(), 1);
		start.setHours(0, 0, 0, 0);
	} else if (period === Period.PREV_MONTH) {
		start.setMonth(now.getMonth() - 1, 1);
		start.setHours(0, 0, 0, 0);
		now.setMonth(now.getMonth(), 1);
		now.setHours(0, 0, 0, 0);
	} else if (period === Period.THIS_YEAR) {
		start.setMonth(0, 1);
		start.setHours(0, 0, 0, 0);
	} else if (period === Period.PREV_YEAR) {
		start.setFullYear(now.getFullYear() - 1, 0, 1);
		start.setHours(0, 0, 0, 0);
		now.setFullYear(now.getFullYear() - 1, 11, 31);
		now.setHours(23, 59, 59, 999);
	}

	return [start, now];
}
