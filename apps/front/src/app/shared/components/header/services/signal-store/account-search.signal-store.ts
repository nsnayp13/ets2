import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { AccountSearch } from '@common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { AccountSearchUseCase } from '../use-case/account-search.use-case';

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
		const selectClientUseCase = inject(AccountSearchUseCase);

		return {
			loadAccountSearch(value: string) {
				patchState(store, { loading: true });

				selectClientUseCase.execute(value).subscribe({
					next: (result: AccountSearch[]) => {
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
				// Здесь нужно передать начальное значение для поиска, если необходимо
				// this.loadAccountSearch('');
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
