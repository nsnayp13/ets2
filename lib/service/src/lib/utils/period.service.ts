import { Injectable } from '@nestjs/common';
import { periodToDate, Period } from '@ets/types/ts';

@Injectable()
export class PeriodService {
	/**
	 * Производственный календарь РФ (5/2): `holidays` — нерабочие дни года (номер дня года 1…365/366),
	 * `workingWeekends` — субботы/воскресенья, которые являются рабочими (переносы).
	 * Для каждого года — отдельно (ПП о переносах, сдвиг дней недели).
	 */
	private readonly productionCalendarByYear: Readonly<
		Record<number, { holidays: readonly number[]; workingWeekends: readonly number[] }>
	> = {
		2025: {
			holidays: [
				1, 2, 3, 4, 5, 6, 7, 8, 53, 54, 67, 68, 121, 122, 123, 124, 128, 129, 130, 131, 163, 164,
				165, 166, 306, 307, 308, 365,
			],
			workingWeekends: [122, 365, 128, 164, 307, 305],
		},
		2026: {
			holidays: [
				1, 2, 3, 4, 5, 6, 7, 8, 9, 53, 54, 67, 68, 121, 122, 123, 129, 130, 131, 163, 164, 165, 308,
				365,
			],
			/** В 2026 нет рабочих суббот/воскресений вне праздничных блоков (переносы 3→9 янв и 4 янв→31 дек дают выходные в будни). */
			workingWeekends: [],
		},
	};

	private productionCalendarForYear(year: number): {
		holidays: readonly number[];
		workingWeekends: readonly number[];
	} {
		return this.productionCalendarByYear[year] ?? this.productionCalendarByYear[2026];
	}

	private isWorkingDayCore(dayOfYear: number, dayOfWeek: number, year: number): boolean {
		const { holidays, workingWeekends } = this.productionCalendarForYear(year);
		const isHoliday = holidays.includes(dayOfYear);
		const isWorkingWeekend = workingWeekends.includes(dayOfYear);
		const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
		return !isHoliday && (!isWeekend || isWorkingWeekend);
	}

	// Рабочие часы: 9:00 - 18:00 (9 часов в день)
	private readonly WORK_START_HOUR = 9;
	private readonly WORK_END_HOUR = 18;
	private readonly WORK_HOURS_PER_DAY = this.WORK_END_HOUR - this.WORK_START_HOUR;

	toDate(period: Period): [Date, Date] {
		// Используем общую функцию из @ets/shared
		return periodToDate(period);
	}

	getWorkDays(startDate: Date, endDate: Date): Date[] {
		const workDays: Date[] = [];
		const currentDate = new Date(startDate);

		while (currentDate <= endDate) {
			const y = currentDate.getFullYear();
			const dayOfYear = this.getDayOfYear(currentDate);
			const dayOfWeek = currentDate.getDay();
			if (this.isWorkingDayCore(dayOfYear, dayOfWeek, y)) {
				workDays.push(new Date(currentDate));
			}

			currentDate.setDate(currentDate.getDate() + 1);
		}

		return workDays;
	}

	/**
	 * Добавляет указанное количество рабочих минут к дате
	 * @param minutes - количество рабочих минут для добавления
	 * @param dateStart - начальная дата в UTC (по умолчанию текущая дата)
	 * @param timezone - часовой пояс в часах относительно UTC (по умолчанию 0)
	 * @returns новая дата в UTC с учетом рабочих дней и времени
	 */
	addWorkingMinutes(minutes: number, dateStart: Date = new Date(), timezone = 0): Date {
		if (minutes <= 0) {
			return new Date(dateStart);
		}

		let currentDateUTC = new Date(dateStart);
		let remainingMinutes = minutes;

		// Если текущее время вне рабочих часов, переходим к следующему рабочему дню
		if (!this.isWithinWorkingHoursInTimezone(currentDateUTC, timezone)) {
			currentDateUTC = this.getNextWorkingDayStartInTimezone(currentDateUTC, timezone);
		}

		while (remainingMinutes > 0) {
			// Проверяем, является ли текущий день рабочим
			if (!this.isWorkingDayInTimezone(currentDateUTC, timezone)) {
				currentDateUTC = this.getNextWorkingDayStartInTimezone(currentDateUTC, timezone);
				continue;
			}

			// Получаем оставшиеся рабочие минуты в текущем дне
			const remainingMinutesInDay = this.getRemainingWorkingMinutesInDayInTimezone(
				currentDateUTC,
				timezone,
			);

			if (remainingMinutesInDay >= remainingMinutes) {
				// Добавляем оставшиеся минуты к текущему времени
				const dateInTimezone = this.convertUTCToTimezone(currentDateUTC, timezone);
				dateInTimezone.setUTCMinutes(dateInTimezone.getUTCMinutes() + remainingMinutes);
				currentDateUTC = this.convertTimezoneToUTC(dateInTimezone, timezone);
				remainingMinutes = 0;
			} else {
				// Используем все оставшиеся минуты дня и переходим к следующему дню
				remainingMinutes -= remainingMinutesInDay;
				currentDateUTC = this.getNextWorkingDayStartInTimezone(currentDateUTC, timezone);
			}
		}

		return currentDateUTC;
	}

	/**
	 * Конвертирует UTC дату в целевую таймзону для расчета рабочего времени
	 */
	private convertUTCToTimezone(dateUTC: Date, timezone: number): Date {
		const targetTime = dateUTC.getTime() + timezone * 60 * 60000;
		return new Date(targetTime);
	}

	/**
	 * Конвертирует дату из целевой таймзоны обратно в UTC
	 */
	private convertTimezoneToUTC(dateInTimezone: Date, timezone: number): Date {
		const utcTime = dateInTimezone.getTime() - timezone * 60 * 60000;
		return new Date(utcTime);
	}

	/**
	 * Получить день года (в указанной таймзоне)
	 */
	private getDayOfYearInTimezone(date: Date, timezone: number): number {
		const dateInTimezone = this.convertUTCToTimezone(date, timezone);
		const startOfYear = Date.UTC(dateInTimezone.getUTCFullYear(), 0, 0) - timezone * 60 * 60000;
		const diff = dateInTimezone.getTime() - startOfYear;
		const oneDay = 1000 * 60 * 60 * 24;
		return Math.floor(diff / oneDay);
	}

	/**
	 * Проверяет, является ли день рабочим (в указанной таймзоне)
	 */
	private isWorkingDayInTimezone(date: Date, timezone: number): boolean {
		const dateInTimezone = this.convertUTCToTimezone(date, timezone);
		const dayOfYear = this.getDayOfYearInTimezone(date, timezone);
		const dayOfWeek = dateInTimezone.getUTCDay();
		const year = dateInTimezone.getUTCFullYear();
		return this.isWorkingDayCore(dayOfYear, dayOfWeek, year);
	}

	/**
	 * Проверяет, находится ли время в пределах рабочих часов (в указанной таймзоне)
	 */
	private isWithinWorkingHoursInTimezone(date: Date, timezone: number): boolean {
		const dateInTimezone = this.convertUTCToTimezone(date, timezone);
		const hour = dateInTimezone.getUTCHours();
		const minute = dateInTimezone.getUTCMinutes();
		const timeInMinutes = hour * 60 + minute;
		const workStartInMinutes = this.WORK_START_HOUR * 60;
		const workEndInMinutes = this.WORK_END_HOUR * 60;

		return timeInMinutes >= workStartInMinutes && timeInMinutes < workEndInMinutes;
	}

	/**
	 * Получает количество оставшихся рабочих минут в текущем дне (в указанной таймзоне)
	 */
	private getRemainingWorkingMinutesInDayInTimezone(date: Date, timezone: number): number {
		const dateInTimezone = this.convertUTCToTimezone(date, timezone);
		const hour = dateInTimezone.getUTCHours();
		const minute = dateInTimezone.getUTCMinutes();
		const currentTimeInMinutes = hour * 60 + minute;
		const workEndInMinutes = this.WORK_END_HOUR * 60;

		return Math.max(0, workEndInMinutes - currentTimeInMinutes);
	}

	/**
	 * Получает начало следующего рабочего дня (в указанной таймзоне)
	 */
	private getNextWorkingDayStartInTimezone(date: Date, timezone: number): Date {
		const dateInTimezone = this.convertUTCToTimezone(date, timezone);
		const nextDayInTimezone = new Date(dateInTimezone.getTime());
		nextDayInTimezone.setUTCDate(nextDayInTimezone.getUTCDate() + 1);
		nextDayInTimezone.setUTCHours(this.WORK_START_HOUR, 0, 0, 0);

		// Конвертируем обратно в UTC для проверки
		let nextDayUTC = this.convertTimezoneToUTC(nextDayInTimezone, timezone);

		// Если следующий день не рабочий, ищем следующий рабочий день
		while (!this.isWorkingDayInTimezone(nextDayUTC, timezone)) {
			nextDayInTimezone.setUTCDate(nextDayInTimezone.getUTCDate() + 1);
			nextDayUTC = this.convertTimezoneToUTC(nextDayInTimezone, timezone);
		}

		return nextDayUTC;
	}

	/**
	 * Проверяет, является ли день рабочим
	 */
	private isWorkingDay(date: Date): boolean {
		return this.isWorkingDayCore(this.getDayOfYear(date), date.getDay(), date.getFullYear());
	}

	/**
	 * Проверяет, находится ли время в пределах рабочих часов
	 */
	private isWithinWorkingHours(date: Date): boolean {
		const hour = date.getHours();
		const minute = date.getMinutes();
		const timeInMinutes = hour * 60 + minute;
		const workStartInMinutes = this.WORK_START_HOUR * 60;
		const workEndInMinutes = this.WORK_END_HOUR * 60;

		return timeInMinutes >= workStartInMinutes && timeInMinutes < workEndInMinutes;
	}

	/**
	 * Получает количество оставшихся рабочих минут в текущем дне
	 */
	private getRemainingWorkingMinutesInDay(date: Date): number {
		const hour = date.getHours();
		const minute = date.getMinutes();
		const currentTimeInMinutes = hour * 60 + minute;
		const workEndInMinutes = this.WORK_END_HOUR * 60;

		return Math.max(0, workEndInMinutes - currentTimeInMinutes);
	}

	/**
	 * Получает начало следующего рабочего дня
	 */
	private getNextWorkingDayStart(date: Date): Date {
		const nextDay = new Date(date);
		nextDay.setDate(nextDay.getDate() + 1);
		nextDay.setHours(this.WORK_START_HOUR, 0, 0, 0);

		// Если следующий день не рабочий, ищем следующий рабочий день
		while (!this.isWorkingDay(nextDay)) {
			nextDay.setDate(nextDay.getDate() + 1);
		}

		return nextDay;
	}

	private getDayOfYear(date: Date): number {
		const start = new Date(date.getFullYear(), 0, 0);
		const diff = date.getTime() - start.getTime();
		const oneDay = 1000 * 60 * 60 * 24;
		return Math.floor(diff / oneDay);
	}
}
