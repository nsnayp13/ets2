import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { Order } from '../../../../../../../common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { OrdersUseCase } from './orders.use-case';

interface OrdersState {
	orders: Order[];
	loading: boolean;
}

export const OrdersStore = signalStore(
	{ providedIn: 'root' },

	withState<OrdersState>({
		orders: [],
		loading: false,
	}),

	withDevtools('OrdersStore'),

	// withComputed(({ orders }) => ({
	// 	partnersWithUsers: computed(() => {
	// 		return orders();
	// 	}),
	// })),

	withMethods(store => {
		const ordersUseCase = inject(OrdersUseCase);

		return {
			loadOrders() {
				patchState(store, { loading: true });

				ordersUseCase.execute().subscribe({
					next: (result: any) => {
						console.log('result', result);
						updateState(store, '[Orders] Заказы', {
							orders: result ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[Orders] Заказы Ошибка', {
							orders: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadOrders();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
