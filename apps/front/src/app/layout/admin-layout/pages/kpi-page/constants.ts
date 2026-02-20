import { environment } from '../../../../../environments/environment';

/**
 * URL для KPI (StatMonitor): все запросы идут в old-ets/kpi/...
 */
/** Базовый URL API KPI: old-ets/kpi (allowed-sections, stat-monitor/all, stat-monitor/user). */
export const KPI_API_BASE = `${environment.apiUrl}/old-ets/kpi`;

/** URL эндпоинта reportResponsible — текущий бек (client/reportResponsible). */
export const KPI_REPORT_RESPONSIBLE_URL = `${environment.apiUrl}/client/reportResponsible`;

export const OLD_LAYOUT_URLS = {
	/** Fallback: старый URL аватара, если нет photoFile.filepath из GraphQL */
	avatarBase: 'https://old.etsgroup.ru/img',
	/** Шкала (scale.svg) */
	scaleImage: 'https://siteapi.etsgroup.ru/media/images/site/scale.svg?r=1',
	/** Стрелка (arrow.svg) */
	arrowImage: 'https://siteapi.etsgroup.ru/media/images/site/arrow.svg?r=1',
} as const;
