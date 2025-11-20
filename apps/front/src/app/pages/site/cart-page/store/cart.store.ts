import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKET } from '../grpaphql/get-basket.query';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { BasketSignalStore } from '../../../../shared/signal-store/basket.signal-store';
import { AccountSignalStore } from '../../../../shared/signal-store/account.signal-store';

@Injectable({ providedIn: 'root' })
export class CartStore {
	offers = signal<OfferCalculated[]>([]);
	private basketQuerySub?: Subscription;
	private basketSignalStore = inject(BasketSignalStore);
	private accountStore = inject(AccountSignalStore);
	private apollo = inject(Apollo);

	loadOffersByBasketId(basketId: number | null) {
		if (this.basketQuerySub) {
			this.basketQuerySub.unsubscribe();
		}
		if (basketId) {
			// Проверяем что accountDetail установлен перед загрузкой корзины
			const accountDetail = this.accountStore.accountDetail();
			if (!accountDetail) {
				// accountDetail не установлен - очищаем offers и выходим
				this.offers.set([]);
				return;
			}

			this.basketQuerySub = this.apollo
				.watchQuery<{ basket: BasketModel }>({
					query: GET_BASKET,
					variables: { id: basketId },
					fetchPolicy: 'network-only',
				})
				.valueChanges.subscribe(({ data }) => {
					this.offers.set(data?.basket?.offers || []);
					const incoming = data?.basket?.sum ?? null;
					const normalizedIncoming =
						incoming !== null && !isNaN(Number(incoming)) ? Number(incoming) : null;
					if (this.basketSignalStore.sum() !== normalizedIncoming) {
						this.basketSignalStore.setSum(normalizedIncoming);
					}
				});
		} else {
			this.offers.set([]);
			if (this.basketSignalStore.sum() !== null) {
				this.basketSignalStore.setSum(null);
			}
		}
	}

	destroy() {
		if (this.basketQuerySub) {
			this.basketQuerySub.unsubscribe();
		}
	}
}
