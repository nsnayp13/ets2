import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_ORDERS } from '../orders.graphql';
import { Order } from '@common/back-gql/graphql';
import { map } from 'rxjs';
import { QueryRef } from '@apollo/client';

@Injectable({ providedIn: 'root' })
export class OrdersService {
	private ordersQuery: QueryRef<{ orders: Order[] }, Record<string, never>> | undefined;

	constructor(private apollo: Apollo) {}

	// initQuery() {
	// 	this.ordersQuery = this.apollo.watchQuery<{ orders: Order[] }, Record<string, never>>({
	// 		query: GET_ORDERS,
	// 		fetchPolicy: 'no-cache',
	// 	});
	// }

	getAll() {
		return this.apollo.watchQuery({ query: GET_ORDERS, fetchPolicy: 'cache-and-network' })
			.valueChanges;
	}

	getOrders() {
		return this.apollo
			.watchQuery<{ orders: Order[] }>({
				query: GET_ORDERS,
				fetchPolicy: 'no-cache',
			})
			.valueChanges.pipe(
				map(result => {
					return result.data.orders;
				}),
			);
	}

	refetch() {
		return this.apollo
			.watchQuery({ query: GET_ORDERS, fetchPolicy: 'cache-and-network' })
			.refetch();
	}
}
