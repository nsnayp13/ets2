/**
 * Типы и интерфейсы для универсального lookup компонента
 */

import { Observable } from 'rxjs';
import type { DocumentNode } from 'graphql';

/** Опция для выпадающего списка */
export interface LookupOption {
	label: string;
	value: number;
	photo?: string | null;
	active?: boolean | null;
	/** Вторая строка (мелкий текст), напр. подразделение */
	subtitle?: string | null;
}

/** Функция для проверки прав на редактирование */
export type CanEditFn = (currentValue: number | null) => Promise<boolean> | boolean;

/** Конфигурация для lookup компонента */
export interface LookupConfig<TItem = unknown, TFilter = Record<string, unknown>> {
	/** Минимальная длина поиска */
	minSearchLength?: number;
	/** Дебаунс для поиска (мс) */
	debounceTime?: number;
	/** Placeholder для селекта */
	placeholder?: string;
	/** Placeholder для фильтра */
	filterPlaceholder?: string;
	/** Функция для преобразования данных в label */
	labelFn: (item: TItem) => string;
	/** Вторая строка под label (опционально), напр. подразделение */
	subtitleFn?: (item: TItem) => string | null | undefined;
	/** Функция для получения ID из данных */
	idFn: (item: TItem) => number;
	/** Функция для создания фильтра из поискового текста */
	createFilterFromSearch?: (searchText: string) => TFilter;
	/** Базовый фильтр, который всегда применяется */
	baseFilter?: TFilter;
	/** Размер селекта */
	size?: 'small' | 'large';
	/** Функция для проверки прав на редактирование (опционально) */
	canEditFn?: CanEditFn;
}

/** Интерфейс для фасада lookup (опциональный, для документации) */
export interface LookupFacade<TItem = unknown, TFilter = Record<string, unknown>> {
	/** Получить элемент по ID */
	getById(query: GetItemQuery<TItem>): Observable<TItem | null>;
	/** Поиск элементов по фильтру */
	search(query: GetItemsQuery<TItem, TFilter>): Observable<TItem[]>;
}

/** Тип для GraphQL запроса одного элемента */
export interface GetItemQuery<_TItem = unknown> {
	query: DocumentNode;
	variables: { id: number };
}

/** Тип для GraphQL запроса списка элементов */
export interface GetItemsQuery<_TItem = unknown, TFilter = Record<string, unknown>> {
	query: DocumentNode;
	variables: { filter: TFilter };
}
