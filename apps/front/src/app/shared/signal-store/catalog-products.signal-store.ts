import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import type { CatalogProductOutput } from '@common/back-gql/graphql';
import { CatalogProductsGraphqlService } from '../graphql/catalog/catalog-products.graphql';
import { Subscription } from 'rxjs';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';

interface CatalogProductsState {
	products: CatalogProductOutput[];
	loading: boolean;
	error: string | null;
	catalogLevelId: number | null;
}

/**
 * Сигнальный стор продуктов каталога.
 *
 * Ответственность:
 * - хранит текущий список products для выбранного catalogLevelId;
 * - управляет флагами loading/error;
 * - не подписывается сам на себя и не вызывает load() из реакций,
 *   поэтому зацикливаний нет. Загрузка инициируется только извне (например, кликом по дереву).
 */
export const CatalogProductsStore = signalStore(
	{ providedIn: 'root' },
	withState<CatalogProductsState>({
		products: [],
		loading: false,
		error: null,
		catalogLevelId: null,
	}),

	withDevtools('CatalogProductsStore'),
	withMethods(store => {
		const api = inject(CatalogProductsGraphqlService) as CatalogProductsGraphqlService;
		let currentSub: Subscription | null = null;

		return {
			/** Устанавливает идентификатор уровня каталога (без загрузки) */
			setCatalogLevelId(catalogLevelId: number | null) {
				patchState(store, { catalogLevelId });
			},

			/** Загружает продукты каталога по текущему или переданному catalogLevelId */
			load(params?: {
				catalogLevelId?: number | null;
				hitId?: number | null;
				networkOnly?: boolean;
			}) {
				const nextId = params?.catalogLevelId ?? store.catalogLevelId();
				if (nextId === null || nextId === undefined) {
					// Нет параметра — очищаем данные и выходим
					updateState(store, '[CatalogProducts] Skip load (no id)', {
						products: [],
						loading: false,
						error: null,
					});
					return;
				}

				patchState(store, { catalogLevelId: nextId });

				if (currentSub) {
					currentSub.unsubscribe();
					currentSub = null;
				}

				patchState(store, { loading: true, error: null });

				const hitId = params?.hitId ?? null;
				const query = params?.networkOnly
					? api.getCatalogProductsLoader(nextId, hitId)
					: api.getCatalogProducts(nextId, hitId);

				currentSub = query.valueChanges.subscribe({
					next: result => {
						const products = (result.data?.catalogProducts ??
							[]) as CatalogProductOutput[];
						updateState(store, '[CatalogProducts] Load success', {
							products,
							loading: false,
							error: null,
						});
					},
					error: err => {
						updateState(store, '[CatalogProducts] Load error', {
							loading: false,
							error: (err?.message ?? 'Failed to load catalog products') as string,
						});
					},
				});
			},

			/** Удобный алиас: загрузить конкретный catalogLevelId */
			loadFor(
				catalogLevelId: number,
				opts?: { hitId?: number | null; networkOnly?: boolean },
			) {
				this.load({ catalogLevelId, hitId: opts?.hitId, networkOnly: opts?.networkOnly });
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			// Автозагрузка только если id уже известен (например, восстановлен из URL/сессии)
			const id = store.catalogLevelId();
			if (id !== null && id !== undefined) {
				store.load();
			}
		},
	})),
);
