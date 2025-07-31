import { ChangeDetectionStrategy, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { OfferItemComponent } from '../../../shared/components/offers-list/item/offer-item.component';
import { CartPageFacade } from './cart-page.facade';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { BasketSignalStore } from '../../../shared/signal-store/basket.signal-store';

@Component({
	selector: 'ets-cart-page',
	imports: [CommonModule, CartComponent, SidebarComponent, OfferItemComponent],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent implements OnDestroy {
	readonly facade = inject(CartPageFacade);
	private readonly localStorageSync = inject(LocalStorageSyncService);
	private readonly basketSignalStore = inject(BasketSignalStore);

	sidebarWidth = '400px';

	get basketActiveId() {
		return this.facade.basketActiveId;
	}

	get offers() {
		return this.facade.sortedOffers; // Используем отсортированные offers
	}

	get baskets() {
		return this.facade.baskets;
	}

	get totalCartQuantity() {
		// Используем количество товаров из корзины (offers.length)
		return this.facade.offers().length;
	}

	ngOnDestroy() {
		this.facade.destroy();
	}
}
