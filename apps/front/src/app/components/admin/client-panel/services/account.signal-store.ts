import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { AccountOutput } from '@common/back-gql/graphql';

interface AccountState {
	items: AccountOutput[];
	loading: boolean;
}

export const AccountStore = signalStore(
	{ providedIn: 'root' },
	withState<AccountState>({ items: [], loading: true }),
	withMethods(store => ({
		setData(items: AccountOutput[]) {
			patchState(store, { items, loading: false });
		},
		setLoading(loading: boolean) {
			patchState(store, { loading });
		},
	})),
);
