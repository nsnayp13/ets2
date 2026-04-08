import { environment } from '../../../../../environments/environment';

/**
 * URL для KPI (StatMonitor): все запросы идут в old-ets/kpi/...
 */
/** Базовый URL API KPI: old-ets/kpi (allowed-sections, stat-monitor/all, stat-monitor/user). */
export const KPI_API_BASE = `${environment.apiUrl}/old-ets/kpi`;

export const OLD_LAYOUT_URLS = {
	/** Fallback: старый URL аватара, если нет photoFile.filepath из GraphQL */
	avatarBase: 'https://old.etsgroup.ru/img',
	/** Шкала (scale.svg) */
	scaleImage: 'https://siteapi.etsgroup.ru/media/images/site/scale.svg?r=1',
	/** Стрелка (arrow.svg) */
	arrowImage: 'https://siteapi.etsgroup.ru/media/images/site/arrow.svg?r=1',
} as const;

/** Норматив ПДЗ к плану продаж: доля месячного плана (KPI-таблица). */
export const PDZ_TO_SALES_PLAN_SHARE = 0.05;

/**
 * Целевые пороги «норма/план» в KPI-таблице (как в Excel-макете).
 * «норма/факт» — вычисляемый % выполнения; зелёный, если факт не хуже нормы.
 */
export const KPI_TABLE_NORM = {
	/** Выполнение плана (продажи, наценка, СТМ, график встреч, звонки и т.п.) */
	executionPercent: 95,
	/** Строка ПДЗ: колонка «норма/план» — целевые 5% от плана продаж (как в «ПДЗ (5%)»). */
	pdzNormPlanTargetPercent: 5,
	/** Порог normMet: «норма/факт» = ПДЗ/денежный план×100, норма при ≤ 100%. */
	pdzVsRubPlanMaxPercent: 100,
	/** Мин. доля портфеля со встречей YTD в «норма/факт» (охват), % */
	portfolioWithoutMeetingsMaxPercent: 90,
	workingKbAB: 60,
	fourMonthPurchasing: 80,
	potentialSales: 50,
	clientInfoFill: 100,
	crmTasks: 95,
	newClientSales: 100,
	/** Звонки: качество (макет) */
	callQuality: 85,
} as const;

/** Роли менеджеров KPI-монитора (совпадают с `MANAGER_REPORT_ROLE_IDS` на бэке). */
export const KPI_MONITOR_ROLE_IDS = [34, 35] as const;

/** Фильтр `GetUsers` для списка карточек StatMonitor. */
export const KPI_STAT_MONITOR_USER_FILTER = {
	roleIds: [...KPI_MONITOR_ROLE_IDS],
	active: true,
} as const;
