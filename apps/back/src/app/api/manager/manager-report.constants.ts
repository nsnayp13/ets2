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

/** Доля целевого количества «работающих» клиентов в классе A/B от числа клиентов этого класса в портфеле (п.п. 12–14 ТЗ). */
export const WORKING_KB_PLAN_SHARE = 0.6;

/** Доля плана «купили за 4 месяца» от числа всех клиентов портфеля (п. 16 ТЗ). */
export const FOUR_MONTH_PURCHASING_PLAN_SHARE = 0.8;

/** Доля плана «соответствие потенциала и продаж» от суммы потенциалов портфеля (п. 17 ТЗ). */
export const POTENTIAL_SALES_CORRESPONDENCE_PLAN_SHARE = 0.5;

/** Целевое число встреч с клиентами портфеля в месяц (накопительный план за год: месяц × эта константа). */
export const PORTFOLIO_MEETINGS_PLAN_PER_MONTH = 5;

/** Норматив суммы ПДЗ: доля от месячного плана продаж (колонка «План» строки ПДЗ). */
export const PDZ_TO_SALES_PLAN_SHARE = 0.05;

/**
 * Целевой охват звонками: доля от числа клиентов портфеля с установленной CRM-связью (`bitrix.dealId`).
 * Совпадает с подписью KPI «(98%)» в макете; колонка «норма/план» для выполнения по-прежнему 95% (`EXECUTION`).
 */
export const CALLS_CURRENT_BASE_PLAN_SHARE = 0.98;

/** Минимальная длительность звонка (сек.), чтобы засчитать клиента во факт по текущей КБ. */
export const CALLS_CURRENT_BASE_MIN_DURATION_SEC = 10;

/**
 * Пороги «норма/план», % — для колонок KPI и флага normMet на бэкенде.
 * Совпадают с целями Excel-макета.
 */
export const KPI_METRIC_NORM_PERCENT = {
	EXECUTION: 95,
	/** Макс. отношение ПДЗ к факту наценки, % */
	PDZ_TO_MARKUP: 5,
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
