/**
 * ID ролей (модуль 5, membership) для отчёта менеджеров.
 * Согласовано с фронтом: task-create-form (`roleIds: [34, 35]`), MCP «менеджеры» (34).
 */
export const MANAGER_REPORT_ROLE_IDS: readonly [number, number] = [34, 35];

/** СТМ WIRKSAM в `prdt.brand` (тот же id, что `WIRKSAM_BRAND_ID` на фронте, SQL `brand_id = 344903`). */
export const WIRKSAM_BRAND_ID = 344903;

/** Доля плана СТМ от общего плана продаж (п. 4 ТЗ `docs/sales-plan-indicators-tz.md`). */
export const STM_SALES_PLAN_SHARE = 0.3;

/** Доля плана по наценке от общего плана продаж (п. 2 ТЗ). */
export const MARKUP_PLAN_SHARE = 0.35;

/** Целевое число встреч с клиентами портфеля в месяц (накопительный план за год: месяц × эта константа). */
export const PORTFOLIO_MEETINGS_PLAN_PER_MONTH = 5;

/** Норматив суммы ПДЗ: доля от месячного плана продаж (колонка «План» строки ПДЗ). */
export const PDZ_TO_SALES_PLAN_SHARE = 0.05;

/** Минимальная длительность звонка (сек.), чтобы засчитать клиента во факт по текущей КБ. */
export const CALLS_CURRENT_BASE_MIN_DURATION_SEC = 10;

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
