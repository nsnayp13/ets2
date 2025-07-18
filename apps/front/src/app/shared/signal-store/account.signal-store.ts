import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';

interface AccountState {
	accountId: number | null;
}

export const AccountSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<AccountState>({ accountId: null }),
	withMethods(store => ({
		setAccountId(id: number) {
			patchState(store, { accountId: id });
		},
	})),
);
