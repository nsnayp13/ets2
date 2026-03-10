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
	companyId: number;
	companyName: string;
	/** Сумма по компании из результата запроса */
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
