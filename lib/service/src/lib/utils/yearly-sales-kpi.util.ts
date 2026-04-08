import type { PeriodService } from './period.service';

export type ManagerKpiWorkDaysPair = { passed: number; remaining: number };

export type ManagerKpiReportWorkDaysShape = {
	month: ManagerKpiWorkDaysPair;
	year: ManagerKpiWorkDaysPair;
};

/**
 * Прогноз продаж на конец календарного года по рабочим дням (аналог месячного прогноза в manager-report.resolver).
 */
export function yearlyForecastSalesByWorkDays(
	periodService: PeriodService,
	factYearToDate: number,
	now: Date,
): number {
	const y = now.getFullYear();
	const yearStart = new Date(y, 0, 1, 0, 0, 0, 0);
	const yearEnd = new Date(y, 11, 31, 0, 0, 0, 0);
	const todayStart = new Date(y, now.getMonth(), now.getDate(), 0, 0, 0, 0);

	const workDaysInYear = periodService.getWorkDays(yearStart, yearEnd).length;
	if (workDaysInYear <= 0) {
		return Math.round(factYearToDate);
	}

	const workDaysElapsed = periodService.getWorkDays(yearStart, todayStart).length;
	if (workDaysElapsed <= 0) {
		return Math.round(factYearToDate);
	}

	return Math.round((factYearToDate * workDaysInYear) / workDaysElapsed);
}

/**
 * Рабочие дни: в месяце и в году — прошло (с 1-го по сегодня) и осталось (с сегодня по конец периода), как в месячном KPI.
 */
export function managerKpiReportWorkDays(
	periodService: PeriodService,
	now: Date,
): ManagerKpiReportWorkDaysShape {
	const y = now.getFullYear();
	const m = now.getMonth();
	const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
	const monthEnd = new Date(y, m + 1, 0, 0, 0, 0, 0);
	const yearStart = new Date(y, 0, 1, 0, 0, 0, 0);
	const yearEnd = new Date(y, 11, 31, 0, 0, 0, 0);
	const todayStart = new Date(y, m, now.getDate(), 0, 0, 0, 0);

	return {
		month: {
			passed: periodService.getWorkDays(monthStart, todayStart).length,
			remaining: periodService.getWorkDays(todayStart, monthEnd).length,
		},
		year: {
			passed: periodService.getWorkDays(yearStart, todayStart).length,
			remaining: periodService.getWorkDays(todayStart, yearEnd).length,
		},
	};
}
