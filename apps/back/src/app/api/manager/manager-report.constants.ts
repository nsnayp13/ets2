/**
 * ID ролей (модуль 5, membership) для отчёта менеджеров.
 * Согласовано с фронтом: task-create-form (`roleIds: [34, 35]`), MCP «менеджеры» (34).
 */
export const MANAGER_REPORT_ROLE_IDS: readonly [number, number] = [34, 35];

/** СТМ WIRKSAM и доля плана СТМ — единый источник в `@ets/service` (`plan-year-sales-config`). */
export {
	PLAN_REPORT_STM_SALES_PLAN_SHARE as STM_SALES_PLAN_SHARE,
	PLAN_REPORT_WIRKSAM_BRAND_ID as WIRKSAM_BRAND_ID,
} from '@ets/service';

/** Доля плана по наценке от общего плана продаж (п. 2 ТЗ). */
export const MARKUP_PLAN_SHARE = 0.35;

/**
 * Эталонная норма встреч с клиентами портфеля в «среднем» месяце (масштабируется по рабочим дням месяца
 * и суммируется YTD в `portfolioMeetingsYtdPlanCount` / `portfolioMeetingsPlanCountForCalendarMonth`).
 */
export const PORTFOLIO_MEETINGS_PLAN_PER_MONTH = 5;

/** Норматив суммы ПДЗ: доля от месячного плана продаж (колонка «План» строки ПДЗ). */
export const PDZ_TO_SALES_PLAN_SHARE = 0.05;

/** Минимальная длительность звонка (сек.), чтобы засчитать клиента во факт по текущей КБ. */
export const CALLS_CURRENT_BASE_MIN_DURATION_SEC = 10;

/** Пороги месячного плана продаж (₽) для планов «новые клиенты». */
export const KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB = {
	TWO_MILLION: 2_000_000,
	FIVE_MILLION: 5_000_000,
	TEN_MILLION: 10_000_000,
} as const;

/**
 * План «продажи новым клиентам» (шт. клиентов в месяц) от месячного плана продаж, ₽.
 * до 5 млн → 3; до 10 млн → 2; свыше 10 млн → 1.
 */
export function kpiSalesNewClientsPlanCountFromMonthlySalesPlanRub(
	salesMonthlyPlanRub: number | null | undefined,
): number | null {
	const p = Number(salesMonthlyPlanRub);
	if (!Number.isFinite(p) || p <= 0) {
		return null;
	}
	if (p <= KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB.FIVE_MILLION) {
		return 3;
	}
	if (p <= KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB.TEN_MILLION) {
		return 2;
	}
	return 1;
}

/**
 * План «звонки новым клиентам» (шт. звонков в месяц) от месячного плана продаж, ₽.
 * Первая ступень в ТЗ «до 2-х» трактуется как до 2 млн ₽.
 */
export function kpiCallsNewClientsPlanCountFromMonthlySalesPlanRub(
	salesMonthlyPlanRub: number | null | undefined,
): number | null {
	const p = Number(salesMonthlyPlanRub);
	if (!Number.isFinite(p) || p <= 0) {
		return null;
	}
	if (p <= KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB.TWO_MILLION) {
		return 100;
	}
	if (p <= KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB.FIVE_MILLION) {
		return 50;
	}
	if (p <= KPI_NEW_CLIENT_PLAN_THRESHOLDS_RUB.TEN_MILLION) {
		return 20;
	}
	return 10;
}

/**
 * Пороги «норма/план», % — для колонок KPI и флага normMet на бэкенде.
 * Совпадают с целями Excel-макета.
 */
export const KPI_METRIC_NORM_PERCENT = {
	EXECUTION: 95,
	/** Строка ПДЗ: колонка «норма/план» — целевая доля ПДЗ от плана продаж, % (= `PDZ_TO_SALES_PLAN_SHARE`×100). */
	PDZ_NORM_PLAN_TARGET_PERCENT: 5,
	/** Строка ПДЗ: порог для normMet — «норма/факт» = ПДЗ/денежный план×100, норма при ≤ 100%. */
	PDZ_VS_RUB_PLAN_MAX_PERCENT: 100,
	/** Мин. доля клиентов портфеля с встречей YTD в «норма/факт»; норма выполнена при норма/факт ≥ порога. */
	PORTFOLIO_WITHOUT_MEETINGS: 90,
	WORKING_KB: 60,
	FOUR_MONTH_PURCHASING: 80,
	POTENTIAL_SALES: 50,
	CLIENT_INFO_FILL: 100,
	CRM_TASKS: 95,
	NEW_CLIENT_SALES: 100,
	CALL_QUALITY: 85,
	/** Дневной факт к дневному плану — сравнение с 100% */
	SALES_DAILY: 100,
} as const;
