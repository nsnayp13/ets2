/**
 * Типы для страницы акций.
 * - single_prizes: призовые места (топ-3 или N мест — выигрывают только несколько)
 * - group_prizes: несколько групп со своими призовыми местами
 * - no_prizes: все зарабатывают — распределение соразмерно вкладу, нет «выигрывают только 3 места»
 */

import {
	RealizationSummaryFilterInput,
	RealizationSummaryFilterInputClientCtx,
} from "@common/back-gql/graphql";

/** Критерии выборки клиентов: clients(includeSummaryFilters, excludeSummaryFilters) */
export interface PromotionClientSummaryFilters {
	includeSummaryFilters: RealizationSummaryFilterInputClientCtx[];
	excludeSummaryFilters?: RealizationSummaryFilterInputClientCtx[];
}

/**
 * Источник данных для таблицы акции — два типа:
 * - summary: один запрос summary(filter), period подставляется из dateFrom/dateTo
 * - client: сначала clients(includeSummaryFilters, excludeSummaryFilters), затем summary(filter + clientIds)
 */
export type PromotionDataSettings =
	| {
			type: 'summary';
			/** Фильтр для запроса summary. period добавится из периода акции. */
			filter: RealizationSummaryFilterInput;
	  }
	| {
			type: 'client';
			/** Критерии выборки клиентов; затем summary с подставленными clientIds */
			clientSummaryFilters: PromotionClientSummaryFilters;
			/** Фильтр для summary (period и clientIds подставятся при запросе). */
			filter: RealizationSummaryFilterInput;
	  };

/** Тип акции по способу распределения призов */
export type PromotionType = 'no_prizes' | 'single_prizes' | 'group_prizes';

/** Одно призовое место */
export interface PrizePlace {
	place: number;
	label?: string;
	reward?: string;
}

/** Группа призовых мест (например, по регионам или номинациям) */
export interface PrizeGroup {
	id: string;
	name: string;
	places: PrizePlace[];
}

/** Элемент списка клиентов для колонки типа clientLinks (ссылка + сумма в popover) */
export interface PromotionClientLinkItem {
	/** Счёт по клиенту (clientId): уникальная строка в списке; для старых мапперов может не быть */
	clientId?: number;
	companyId?: number;
	companyName: string;
	/** Сумма по клиенту/компании из результата запроса */
	sum?: number;
}

/** Конфигурация колонки таблицы (зависит от настроек акции) */
export interface PromotionTableColumnConfig {
	field: string;
	header: string;
	type?: 'string' | 'number' | 'date' | 'datetime' | 'boolean' | 'clientLinks';
	format?: string;
	visible?: boolean;
}

/** Настройки акции: колонки, источник данных, маппер */
export interface PromotionSettings {
	tableColumns?: PromotionTableColumnConfig[];
	/** Как загружать данные: summary (один запрос) или client (сначала клиенты по критериям, потом summary по ним) */
	data?: PromotionDataSettings;
	/** @deprecated Использовать data: { type: 'summary', filter }. Оставлено для обратной совместимости. */
	filter?: RealizationSummaryFilterInput;
	/** Ключ маппера из реестра promotionMappers */
	mapper?: string;
	/** Период для запроса данных (если задан — используется вместо dateFrom/dateTo акции) */
	dataPeriod?: { dateFrom: Date; dateTo: Date };
}

/** Модель акции */
export interface Promotion {
	id: number;
	name: string;
	dateFrom: Date | string;
	dateTo: Date | string;
	type: PromotionType;
	description?: string;
	/** Призовые места (для type === 'single_prizes') */
	places?: PrizePlace[];
	/** Группы призовых мест (для type === 'group_prizes') */
	groups?: PrizeGroup[];
	/** Настройки: колонки таблицы и т.д. */
	settings?: PromotionSettings;
	/** Текст/описание распределения призов */
	distribution?: string;
	/** Данные для таблицы (строки зависят от settings.tableColumns) */
	tableData?: Record<string, unknown>[];
}

/**
 * ID товаров из настроек акции: `settings.filter.productIds` или `settings.data.filter.productIds`.
 * Порядок как в конфиге (для отображения таблицы ассортимента).
 */
export function extractPromotionProductIds(promotion: Promotion | null): number[] {
	if (!promotion?.settings) return [];
	const parseIds = (raw: unknown): number[] => {
		if (!Array.isArray(raw) || raw.length === 0) return [];
		return raw
			.map(x => (typeof x === 'bigint' ? Number(x) : Number(x)))
			.filter(n => Number.isFinite(n) && n > 0);
	};
	const legacy = promotion.settings.filter as { productIds?: unknown } | undefined;
	if (legacy?.productIds != null) {
		const ids = parseIds(legacy.productIds);
		if (ids.length) return ids;
	}
	const data = promotion.settings.data;
	if (data && (data.type === 'summary' || data.type === 'client')) {
		const f = data.filter as { productIds?: unknown };
		if (f?.productIds != null) {
			const ids = parseIds(f.productIds);
			if (ids.length) return ids;
		}
	}
	return [];
}
