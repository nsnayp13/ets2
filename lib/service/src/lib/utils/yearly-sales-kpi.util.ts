import type { PeriodService } from './period.service';

export type ManagerKpiWorkDaysPair = { passed: number; remaining: number };

/**
 * Среднее число рабочих дней на календарный месяц в году (рабочие дни года / 12).
 * База для масштабирования месячной нормы встреч (см. {@link portfolioMeetingsPlanCountForCalendarMonth}).
 */
function yearAverageWorkDaysPerCalendarMonth(
	periodService: PeriodService,
	calendarYear: number,
): number {
	const yearStart = new Date(calendarYear, 0, 1, 0, 0, 0, 0);
	const yearEnd = new Date(calendarYear, 11, 31, 0, 0, 0, 0);
	const w = periodService.getWorkDays(yearStart, yearEnd).length;
	return w > 0 ? w / 12 : 0;
}

/**
 * План встреч портфеля за календарный месяц: норма `meetingsNormPerReferenceMonth` (напр. 5)
 * масштабируется на рабочие дни месяца относительно среднего числа рабочих дней в месяце года.
 */
export function portfolioMeetingsPlanCountForCalendarMonth(
	periodService: PeriodService,
	calendarYear: number,
	monthIndex0: number,
	meetingsNormPerReferenceMonth: number,
): number {
	const monthStart = new Date(calendarYear, monthIndex0, 1, 0, 0, 0, 0);
	const monthEnd = new Date(calendarYear, monthIndex0 + 1, 0, 0, 0, 0, 0);
	const wdMonth = periodService.getWorkDays(monthStart, monthEnd).length;
	const avg = yearAverageWorkDaysPerCalendarMonth(periodService, calendarYear);
	if (avg <= 0) {
		return Math.round(meetingsNormPerReferenceMonth);
	}
	return Math.round((meetingsNormPerReferenceMonth * wdMonth) / avg);
}

/** Кумулятивный план встреч YTD (январь — текущий месяц), нормированный по рабочим дням месяцев. */
export function portfolioMeetingsYtdPlanCount(
	periodService: PeriodService,
	now: Date,
	meetingsNormPerReferenceMonth: number,
): number {
	const y = now.getFullYear();
	const cur = now.getMonth();
	let sum = 0;
	for (let m = 0; m <= cur; m++) {
		sum += portfolioMeetingsPlanCountForCalendarMonth(
			periodService,
			y,
			m,
			meetingsNormPerReferenceMonth,
		);
	}
	return sum;
}

/** Месячная экстраполяция счётчика по рабочим дням (MTD → конец месяца). */
export function monthlyForecastByWorkDays(
	periodService: PeriodService,
	factAmount: number,
	now: Date,
): number {
	const y = now.getFullYear();
	const m = now.getMonth();
	const monthStart = new Date(y, m, 1, 0, 0, 0, 0);
	const monthEnd = new Date(y, m + 1, 0, 0, 0, 0, 0);
	const todayStart = new Date(y, m, now.getDate(), 0, 0, 0, 0);

	const workDaysInMonth = periodService.getWorkDays(monthStart, monthEnd).length;
	if (workDaysInMonth <= 0) {
		return Math.round(factAmount);
	}

	const workDaysElapsed = periodService.getWorkDays(monthStart, todayStart).length;
	if (workDaysElapsed <= 0) {
		return Math.round(factAmount);
	}

	const remainingWorkDaysFromToday = periodService.getWorkDays(todayStart, monthEnd).length;
	if (remainingWorkDaysFromToday <= 0) {
		return Math.round(factAmount);
	}

	return Math.round((factAmount * workDaysInMonth) / workDaysElapsed);
}

export type ManagerKpiReportWorkDaysShape = {
	month: ManagerKpiWorkDaysPair;
	year: ManagerKpiWorkDaysPair;
};

/** Прогноз на конец календарного года по рабочим дням (YTD → конец года; тот же принцип, что {@link monthlyForecastByWorkDays}). */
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
 * Рабочие дни для отображения (KPI New `reportWorkDays`): без двойного учёта «сегодня».
 * `passed` — завершённые рабочие дни с начала периода по **вчера** включительно;
 * `remaining` — с **сегодня** по конец периода (сегодня только здесь), в том же смысле, что «оставшиеся рабочие дни» в `salesCatchUpTodayPlanAmount` (бек).
 * Сумма `passed + remaining` по году/месяцу равна числу рабочих дней в этом году/месяце по календарю.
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
	const yesterdayStart = new Date(todayStart);
	yesterdayStart.setDate(yesterdayStart.getDate() - 1);

	const monthPassed =
		yesterdayStart >= monthStart
			? periodService.getWorkDays(monthStart, yesterdayStart).length
			: 0;
	const yearPassed =
		yesterdayStart >= yearStart ? periodService.getWorkDays(yearStart, yesterdayStart).length : 0;

	return {
		month: {
			passed: monthPassed,
			remaining: periodService.getWorkDays(todayStart, monthEnd).length,
		},
		year: {
			passed: yearPassed,
			remaining: periodService.getWorkDays(todayStart, yearEnd).length,
		},
	};
}
