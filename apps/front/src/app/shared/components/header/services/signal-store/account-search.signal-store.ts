import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { AccountSearch } from '../../../../../../../../common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { SearchHeaderUseCase } from '../use-case/search-header.use-case';

interface AccountSearchState {
	selectClient: AccountSearch[];
	loading: boolean;
}

export const AccountSearchStore = signalStore(
	{ providedIn: 'root' },

	withState<AccountSearchState>({
		selectClient: [],
		loading: false,
	}),

	withDevtools('AccountSearchStore'),

	withMethods(store => {
		const selectClientUseCase = inject(SearchHeaderUseCase);

		return {
			loadAccountSearch() {
				patchState(store, { loading: true });

				selectClientUseCase.execute().subscribe({
					next: (result: any) => {
						updateState(store, '[AccountSearch] Поиск по аккаунту в header', {
							selectClient: result ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[AccountSearch] Поиск по аккаунту в header Ошибка', {
							selectClient: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadAccountSearch();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
