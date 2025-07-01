import { Injectable } from '@nestjs/common';

export enum Period {
	LAST_24H = 'last24h',
	TODAY = 'today',
	YESTERDAY = 'yesterday',
	THIS_MONTH = 'thisMonth',
	PREV_MONTH = 'prevMonth',
	THIS_YEAR = 'thisYear',
}

@Injectable()
export class PeriodService {
	// проверено на 2025
	private holidays = [
		1, 2, 3, 4, 5, 6, 7, 8, 53, 54, 67, 68, 121, 122, 123, 124, 128, 129, 130, 131, 163, 164,
		165, 166, 306, 307, 308, 365,
	];

	private working_weekends = [122, 365, 128, 164, 307];

	utc(date: Date) {
		return new Date(
			Date.UTC(
				date.getFullYear(),
				date.getMonth(),
				date.getDate(),
				date.getHours(),
				date.getMinutes(),
				date.getSeconds(),
				date.getMilliseconds(),
			),
		);
	}

	toDate(period: Period): [Date, Date] {
		const now = new Date();
		const start = new Date();

		if (period === Period.LAST_24H) {
			start.setDate(now.getDate() - 1);
		} else if (period === Period.TODAY) {
			start.setHours(0, 0, 0, 0);
		} else if (period === Period.YESTERDAY) {
			start.setDate(now.getDate() - 1);
			start.setHours(0, 0, 0, 0);
			now.setHours(0, 0, 0, 0);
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
		}

		return [this.utc(start), this.utc(now)];
	}

	getWorkDays(startDate: Date, endDate: Date): Date[] {
		const workDays: Date[] = [];
		const currentDate = new Date(startDate);

		while (currentDate <= endDate) {
			const dayOfYear = this.getDayOfYear(currentDate);
			const dayOfWeek = currentDate.getDay();

			// Проверяем, является ли день рабочим
			const isHoliday = this.holidays.includes(dayOfYear);
			const isWorkingWeekend = this.working_weekends.includes(dayOfYear);
			const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // 0 = воскресенье, 6 = суббота

			// День рабочий если: не праздник И (не выходной ИЛИ рабочий выходной)
			if (!isHoliday && (!isWeekend || isWorkingWeekend)) {
				workDays.push(new Date(currentDate));
			}

			currentDate.setDate(currentDate.getDate() + 1);
		}

		return workDays;
	}

	private getDayOfYear(date: Date): number {
		const start = new Date(date.getFullYear(), 0, 0);
		const diff = date.getTime() - start.getTime();
		const oneDay = 1000 * 60 * 60 * 24;
		return Math.floor(diff / oneDay);
	}
}
