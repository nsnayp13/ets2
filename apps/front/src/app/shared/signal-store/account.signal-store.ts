import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withDevtools } from '@angular-architects/ngrx-toolkit';
import { AccountDetail } from '@common/back-gql/graphql';

interface AccountState {
	accountId: number | null;
	accountDetail: AccountDetail | null;
}

export const AccountSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<AccountState>({
		accountId: null,
		accountDetail: null,
	}),
	withDevtools('AccountSignalStore'),
	withMethods(store => ({
		setAccountId(id: number) {
			patchState(store, { accountId: id });
		},
		setAccountDetail(accountDetail: AccountDetail) {
			patchState(store, {
				accountId: accountDetail.id,
				accountDetail,
			});
		},
		clearAccount() {
			patchState(store, {
				accountId: null,
				accountDetail: null,
			});
		},
	})),
);
