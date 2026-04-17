import type { PeriodService } from './period.service';

export type ManagerKpiWorkDaysPair = { passed: number; remaining: number };

/** Эталонная месячная норма встреч портфеля (аргумент {@link portfolioMeetingsPlanCountForCalendarMonth}). */
export const PORTFOLIO_MEETINGS_PLAN_PER_MONTH = 5;

/** Годовой план встреч: 12 × месячная норма (знаменатель прогноза % YTD). */
export const PORTFOLIO_MEETINGS_ANNUAL_PLAN_COUNT = 12 * PORTFOLIO_MEETINGS_PLAN_PER_MONTH;

/**
 * План встреч за календарный месяц — только норма в месяц (5), без рабочих дней.
 * Рабочие дни используются в прогнозе ({@link monthlyForecastByWorkDays}), не здесь.
 */
export function portfolioMeetingsPlanCountForCalendarMonth(
	_periodService: PeriodService,
	_calendarYear: number,
	_monthIndex0: number,
	meetingsNormPerReferenceMonth: number,
): number {
	return Math.round(meetingsNormPerReferenceMonth);
}

/**
 * План встреч YTD с 1 января по текущий календарный месяц: число месяцев × 5 (прогноз считается отдельно по дням).
 */
export function portfolioMeetingsYtdPlanCount(
	_periodService: PeriodService,
	now: Date,
	meetingsNormPerReferenceMonth: number,
): number {
	return (now.getMonth() + 1) * Math.round(meetingsNormPerReferenceMonth);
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
