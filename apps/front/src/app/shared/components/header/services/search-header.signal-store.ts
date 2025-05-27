import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { ProductSearch } from '../../../../../../../common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { SearchHeaderUseCase } from './search-header.use-case';

interface ProductSearchState {
	productSearch: ProductSearch[];
	loading: boolean;
}

export const ProductSearchStore = signalStore(
	{ providedIn: 'root' },

	withState<ProductSearchState>({
		productSearch: [],
		loading: false,
	}),

	withDevtools('ProductSearchStore'),

	withMethods(store => {
		const productSearchUseCase = inject(SearchHeaderUseCase);

		return {
			loadProductSearch() {
				patchState(store, { loading: true });

				productSearchUseCase.execute().subscribe({
					next: (result: any) => {
						console.log('result', result);
						updateState(store, '[ProductSearch] Поиск в header', {
							productSearch: result ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[ProductSearch] Поиск в header Ошибка', {
							productSearch: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadProductSearch();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
