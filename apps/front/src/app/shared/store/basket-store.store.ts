import { Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class BasketStore {
	readonly baskets = signal<BasketModel[]>([]);

	constructor(private apollo: Apollo) {
		this.loadBaskets();
	}

	loadBaskets() {
		this.apollo
			.watchQuery<{ baskets: BasketModel[] }>({ query: GET_BASKETS })
			.valueChanges.subscribe(({ data }) => {
				this.baskets.set(data?.baskets || []);
			});
	}
}
