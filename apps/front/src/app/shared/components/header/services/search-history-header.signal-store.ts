import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { ProductHitHistory } from '../../../../../../../common/back-gql/graphql';
import { SearchHistoryHeaderUseCase } from './search-history-header.use-case';

interface ProductHistorySearchState {
	productHistorySearch: ProductHitHistory[];
	loading: boolean;
}

export const ProductHistorySearchStore = signalStore(
	{ providedIn: 'root' },

	withState<ProductHistorySearchState>({
		productHistorySearch: [],
		loading: false,
	}),

	withDevtools('ProductHistorySearchStore'),

	withMethods(store => {
		const productHistorySearchUseCase = inject(SearchHistoryHeaderUseCase);

		return {
			loadProductHistorySearch() {
				patchState(store, { loading: true });

				productHistorySearchUseCase.execute().subscribe({
					next: (result: any) => {
						console.log('result', result);
						updateState(store, '[ProductHistorySearch] История поиска в header', {
							productHistorySearch: result ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(
							store,
							'[ProductHistorySearch] История поиска в header Ошибка',
							{
								productHistorySearch: [],
								loading: false,
							},
						);
					},
				});
			},

			loadAll() {
				this.loadProductHistorySearch();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
