import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withDevtools } from '@angular-architects/ngrx-toolkit';
import { LookupOption } from './uni-select-lookup.types';

/**
 * Глобальный стор для кэширования lookup данных
 * Кэширует результаты поиска и загруженные элементы по ID
 */
interface LookupCacheState {
	/** Кэш элементов по ID: entityType -> id -> option */
	cacheById: Record<string, Record<number, LookupOption>>;
	/** Кэш результатов поиска: entityType -> searchKey -> options[] */
	cacheBySearch: Record<string, Record<string, LookupOption[]>>;
}

export const UniSelectLookupStore = signalStore(
	{ providedIn: 'root' },
	withState<LookupCacheState>({
		cacheById: {},
		cacheBySearch: {},
	}),
	withDevtools('UniSelectLookupStore'),
	withMethods(store => ({
		/**
		 * Получить опцию из кэша по ID
		 */
		getCachedOption(entityType: string, id: number): LookupOption | null {
			return store.cacheById()[entityType]?.[id] ?? null;
		},

		/**
		 * Сохранить опцию в кэш по ID
		 */
		setCachedOption(entityType: string, id: number, option: LookupOption): void {
			const currentCache = store.cacheById();
			const entityCache = currentCache[entityType] ?? {};
			patchState(store, {
				cacheById: {
					...currentCache,
					[entityType]: {
						...entityCache,
						[id]: option,
					},
				},
			});
		},

		/**
		 * Получить результаты поиска из кэша
		 */
		getCachedSearch(entityType: string, searchKey: string): LookupOption[] | null {
			return store.cacheBySearch()[entityType]?.[searchKey] ?? null;
		},

		/**
		 * Сохранить результаты поиска в кэш
		 */
		setCachedSearch(entityType: string, searchKey: string, options: LookupOption[]): void {
			const currentCache = store.cacheBySearch();
			const entityCache = currentCache[entityType] ?? {};
			patchState(store, {
				cacheBySearch: {
					...currentCache,
					[entityType]: {
						...entityCache,
						[searchKey]: options,
					},
				},
			});
		},

		/**
		 * Очистить кэш для конкретного типа сущности
		 */
		clearCache(entityType: string): void {
			const currentCacheById = store.cacheById();
			const currentCacheBySearch = store.cacheBySearch();
			const { [entityType]: _, ...restById } = currentCacheById;
			const { [entityType]: __, ...restBySearch } = currentCacheBySearch;
			patchState(store, {
				cacheById: restById,
				cacheBySearch: restBySearch,
			});
		},

		/**
		 * Очистить весь кэш
		 */
		clearAllCache(): void {
			patchState(store, {
				cacheById: {},
				cacheBySearch: {},
			});
		},
	})),
);
