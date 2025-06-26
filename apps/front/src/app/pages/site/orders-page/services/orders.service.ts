import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { GET_ORDERS } from '../orders.graphql';
import { Order } from '@common/back-gql/graphql';
import { OrdersStore } from './orders.signal-store';

@Injectable({ providedIn: 'root' })
export class OrdersService {
	private apollo = inject(Apollo);
	private store = inject(OrdersStore);
	private ordersQuery: QueryRef<{ orders: Order[] }, Record<string, never>> | undefined;

	initQuery() {
		if (this.ordersQuery) {
			return;
		}

		this.ordersQuery = this.apollo.watchQuery<{ orders: Order[] }, Record<string, never>>({
			query: GET_ORDERS,
			fetchPolicy: 'cache-and-network',
			errorPolicy: 'all',
		});

		this.ordersQuery.valueChanges.subscribe(result => {
			this.store.updateOrdersState({
				orders: result.data?.orders ?? [],
				loading: result.loading,
			});
		});
	}

	refetch() {
		void this.ordersQuery?.refetch();
	}
}
