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
}
