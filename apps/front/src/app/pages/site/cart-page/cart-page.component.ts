import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	effect,
	inject,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { Apollo } from 'apollo-angular';
import { GET_BASKET } from './get-basket.query';
import { OfferItemComponent } from '../../../shared/components/offers-list/offer-item.component';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';

@Component({
	selector: 'ets-cart-page',
	imports: [CommonModule, CartComponent, SidebarComponent, OfferItemComponent],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
	sidebarWidth = '400px';
	readonly basketStore = inject(BasketStore);
	offers = signal<OfferCalculated[]>([]);
	apollo = inject(Apollo);
	localStorageService = inject(LocalStorageService);
	cdRef = inject(ChangeDetectorRef);

	constructor() {
		effect(() => {
			const baskets = this.basketStore.baskets();
			if (baskets && baskets.length > 0) {
				const basketId = baskets[0].id;
				this.localStorageService.setItem('basketActiveId', basketId);
				this.apollo
					.watchQuery<{ basket: BasketModel }>({
						query: GET_BASKET,
						variables: { id: Number(basketId) },
					})
					.valueChanges.subscribe(({ data }) => {
						this.offers.set(data?.basket?.offers || []);
					});
			}
		});
	}
}
