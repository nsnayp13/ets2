import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKET } from '../grpaphql/get-basket.query';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { BasketSignalStore } from '../../../../shared/signal-store/basket.signal-store';

@Injectable({ providedIn: 'root' })
export class CartStore {
	offers = signal<OfferCalculated[]>([]);
	private basketQuerySub?: Subscription;
	private basketSignalStore = inject(BasketSignalStore);

	constructor(private apollo: Apollo) {}

	loadOffersByBasketId(basketId: number | null) {
		if (this.basketQuerySub) {
			this.basketQuerySub.unsubscribe();
		}
		if (basketId) {
			this.basketQuerySub = this.apollo
				.watchQuery<{ basket: BasketModel }>({
					query: GET_BASKET,
					variables: { id: basketId },
					fetchPolicy: 'network-only',
				})
				.valueChanges.subscribe(({ data }) => {
					this.offers.set(data?.basket?.offers || []);
					this.basketSignalStore.setSum(data?.basket?.sum ?? null);
				});
		} else {
			this.offers.set([]);
			this.basketSignalStore.setSum(null);
		}
	}

	destroy() {
		if (this.basketQuerySub) {
			this.basketQuerySub.unsubscribe();
		}
	}
}
