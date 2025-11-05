import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { LoyaltyProductOutput } from '@common/back-gql/graphql';

interface LoyaltyState {
	items: LoyaltyProductOutput[];
	loading: boolean;
}

export const LoyaltyStore = signalStore(
	{ providedIn: 'root' },
	withState<LoyaltyState>({ items: [], loading: true }),
	withMethods(store => ({
		setData(items: LoyaltyProductOutput[]) {
			patchState(store, { items, loading: false });
		},
		setLoading(loading: boolean) {
			patchState(store, { loading });
		},
	})),
);
