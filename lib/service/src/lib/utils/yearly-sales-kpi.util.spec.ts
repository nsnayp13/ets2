import { PeriodService } from './period.service';
import {
	managerKpiReportWorkDays,
	PORTFOLIO_MEETINGS_PLAN_PER_MONTH,
	portfolioMeetingsYtdPlanCount,
	yearlyForecastSalesByWorkDays,
} from './yearly-sales-kpi.util';

describe('yearly-sales-kpi.util', () => {
	const periodService = new PeriodService();

	it('yearlyForecastSalesByWorkDays: при нуле факта — 0', () => {
		const now = new Date(2026, 3, 8, 12, 0, 0, 0);
		expect(yearlyForecastSalesByWorkDays(periodService, 0, now)).toBe(0);
	});

	it('managerKpiReportWorkDays: структура month/year', () => {
		const now = new Date(2026, 3, 8, 12, 0, 0, 0);
		const w = managerKpiReportWorkDays(periodService, now);
		expect(w.month.passed).toBeGreaterThanOrEqual(0);
		expect(w.month.remaining).toBeGreaterThanOrEqual(0);
		expect(w.year.passed).toBeGreaterThanOrEqual(w.month.passed);
		expect(w.year.remaining).toBeGreaterThanOrEqual(0);
	});

	it('план встреч YTD: календарные месяцы × 5 (апрель = 20)', () => {
		const now = new Date(2026, 3, 16, 12, 0, 0, 0);
		expect(portfolioMeetingsYtdPlanCount(periodService, now, PORTFOLIO_MEETINGS_PLAN_PER_MONTH)).toBe(
			20,
		);
	});
});
