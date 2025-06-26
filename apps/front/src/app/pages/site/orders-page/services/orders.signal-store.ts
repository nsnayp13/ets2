import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { Order } from '@common/back-gql/graphql';
import { withDevtools } from '@angular-architects/ngrx-toolkit';

interface OrdersState {
	orders: Order[];
	loading: boolean;
}

export const OrdersStore = signalStore(
	{ providedIn: 'root' },

	withState<OrdersState>({
		orders: [],
		loading: true,
	}),

	withMethods(store => ({
		updateOrdersState(state: Partial<OrdersState>) {
			patchState(store, state);
		},
	})),

	withDevtools('OrdersStore'),
);
