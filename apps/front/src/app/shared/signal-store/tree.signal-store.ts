import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { CatalogTreeGraphqlService } from '../graphql/catalog/tree.graphql';
import { CatalogLevelOutput } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';

/**
 * Состояние дерева каталога.
 * levels — загруженные уровни каталога;
 * loading — индикатор загрузки текущего запроса;
 * error — текст ошибки последней операции (если была);
 * limit, productId — параметры запроса, влияющие на backend выборку.
 */
interface TreeState {
	levels: CatalogLevelOutput[];
	loading: boolean;
	error: string | null;
	limit: number | null;
	productId: string | null;
	hitId: number | null;
}

export const TreeStore = signalStore(
	{ providedIn: 'root' },
	withState<TreeState>({
		levels: [],
		loading: false,
		error: null,
		limit: null,
		productId: null,
		hitId: null,
	}),

	withDevtools('TreeStore'),
	withMethods(store => {
		const api = inject(CatalogTreeGraphqlService) as CatalogTreeGraphqlService;
		let currentSub: Subscription | null = null;

		return {
			/**
			 * Устанавливает параметры запроса.
			 * Метод не запускает загрузку — только обновляет параметры в сторе.
			 */
			setParams(params: {
				limit?: number | null;
				productId?: string | null;
				hitId?: number | null;
			}) {
				const { limit = null, productId = null, hitId = null } = params ?? {};
				patchState(store, { limit, productId, hitId });
			},

			/**
			 * Выполняет загрузку уровней каталога.
			 * Если переданы параметры — они будут сохранены и использованы в запросе.
			 * Повторный вызов отменяет предыдущую подписку, чтобы избегать гонок данных.
			 */
			load(params?: {
				limit?: number | null;
				productId?: string | null;
				hitId?: number | null;
			}) {
				if (params) {
					const { limit = null, productId = null, hitId = null } = params;
					patchState(store, { limit, productId, hitId });
				}

				if (currentSub) {
					currentSub.unsubscribe();
					currentSub = null;
				}

				patchState(store, { loading: true, error: null });

				// Формируем переменные запроса: сперва используем переданные params, затем fallback к состоянию
				const variables: {
					limit?: number;
					productId?: string;
					hitId?: number;
				} = {};
				const limitVal = params?.limit ?? store.limit();
				const productIdVal = params?.productId ?? store.productId();
				const hitIdVal = params?.hitId ?? store.hitId();

				if (limitVal !== null && limitVal !== undefined)
					variables.limit = limitVal as number;
				if (productIdVal !== null && productIdVal !== undefined)
					variables.productId = productIdVal as string;
				if (hitIdVal !== null && hitIdVal !== undefined)
					variables.hitId = hitIdVal as number;

				currentSub = api.getCatalogTree(variables).subscribe({
					next: result => {
						const levels = (result.data?.catalogLevels ?? []) as CatalogLevelOutput[];
						updateState(store, '[Tree] Load success', {
							levels,
							loading: false,
							error: null,
						});
					},
					error: err => {
						updateState(store, '[Tree] Load error', {
							loading: false,
							error: (err?.message ?? 'Failed to load catalog levels') as string,
						});
					},
				});
			},

			/**
			 * Унифицированная точка входа для загрузки без параметров.
			 * Можно расширять для последовательной загрузки связанных данных.
			 */
			loadAll() {
				this.load();
			},
		};
	}),

	/**
	 * Автоинициализация стора при первом использовании (DI-инжекция).
	 * Вызывает loadAll(), что подгружает дерево с текущими параметрами.
	 */
	withHooks(store => ({
		onInit: () => {
			// Автозагрузка только если заданы параметры (исключаем пустые variables {})
			const hasParams =
				store.productId() !== null || store.limit() !== null || store.hitId() !== null;
			if (hasParams) {
				store.loadAll();
			}
		},
	})),
);
