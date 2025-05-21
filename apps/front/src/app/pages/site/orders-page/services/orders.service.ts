import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_ORDERS } from '../orders.graphql';
import { Order } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class OrdersService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_ORDERS }).valueChanges;
	}

	getOrders() {
		return this.apollo
			.watchQuery<{ orders: Order[] }>({
				query: GET_ORDERS,
			})
			.valueChanges.pipe(
				map(result => {
					return result.data.orders;
				}),
			);
	}
}
