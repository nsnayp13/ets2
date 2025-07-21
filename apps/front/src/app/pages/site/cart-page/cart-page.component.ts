import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	signal,
	computed,
	OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { Apollo } from 'apollo-angular';
import { GET_BASKET } from './get-basket.query';
import { OfferItemComponent } from '../../../shared/components/offers-list/item/offer-item.component';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { SessionService } from '../../../core/services/session.service';

@Component({
	selector: 'ets-cart-page',
	imports: [CommonModule, CartComponent, SidebarComponent, OfferItemComponent],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent implements OnDestroy {
	sessionService = inject(SessionService);

	readonly basketStore = inject(BasketStore);
	readonly baskets = this.basketStore.baskets;

	sidebarWidth = '400px';

	offers = signal<OfferCalculated[]>([]);

	apollo = inject(Apollo);
	localStorageSyncService = inject(LocalStorageSyncService);

	private basketQuerySub?: Subscription;

	// basketActiveId теперь computed signal!
	basketActiveId = computed(() => {
		const productOffer = this.localStorageSyncService.getProductOffer()();
		return productOffer?.basketId ?? null;
	});

	constructor() {
		effect(() => {
			this.sessionService.getSession();

			const basketId = this.basketActiveId();
			if (this.basketQuerySub) {
				this.basketQuerySub.unsubscribe();
			}
			if (basketId) {
				this.basketQuerySub = this.apollo
					.watchQuery<{ basket: BasketModel }>({
						query: GET_BASKET,
						variables: { id: Number(basketId) },
						fetchPolicy: 'network-only', // всегда с сервера
					})
					.valueChanges.subscribe(({ data }) => {
						this.offers.set(data?.basket?.offers || []);
					});
			} else {
				this.offers.set([]);
			}
		});
	}

	ngOnDestroy() {
		if (this.basketQuerySub) {
			this.basketQuerySub.unsubscribe();
		}
	}
}
