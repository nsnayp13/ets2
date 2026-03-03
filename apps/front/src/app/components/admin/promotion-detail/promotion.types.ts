/**
 * Типы для страницы акций.
 * - single_prizes: призовые места (топ-3 или N мест — выигрывают только несколько)
 * - group_prizes: несколько групп со своими призовыми местами
 * - no_prizes: все зарабатывают — распределение соразмерно вкладу, нет «выигрывают только 3 места»
 */

import { RealizationSummaryFilterInput } from "@common/back-gql/graphql";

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

/** Конфигурация колонки таблицы (зависит от настроек акции) */
export interface PromotionTableColumnConfig {
	field: string;
	header: string;
	type?: 'string' | 'number' | 'date' | 'datetime' | 'boolean';
	format?: string;
	visible?: boolean;
}

/** Настройки акции: колонки, фильтр, маппер */
export interface PromotionSettings {
	tableColumns?: PromotionTableColumnConfig[];
	/** Фильтр для summary ( period добавится из dateFrom/dateTo или dataPeriod ) */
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
