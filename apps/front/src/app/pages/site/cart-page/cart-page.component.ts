import { ChangeDetectionStrategy, Component, effect, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { CartStore } from './store/cart.store';
import { OfferItemComponent } from '../../../shared/components/offers-list/item/offer-item.component';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { SessionService } from '../../../core/services/session.service';
import { LocalStorageService } from '../../../core/services/local-storage.service';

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
	readonly cartStore = inject(CartStore);
	readonly baskets = this.basketStore.baskets;

	sidebarWidth = '400px';
	localStorageSyncService = inject(LocalStorageSyncService);
	localStorageService = inject(LocalStorageService);

	// basketActiveId теперь реактивный сигнал из LocalStorageSyncService
	// Он автоматически обновляется при изменении localStorage (выбор корзины)
	basketActiveId = this.localStorageSyncService.basketActiveId;

	get offers() {
		return this.cartStore.offers;
	}

	constructor() {
		// effect будет автоматически срабатывать при каждом изменении basketActiveId
		// и подгружать offers для выбранной корзины
		effect(() => {
			this.sessionService.getSession();
			const basketId = Number(this.basketActiveId());
			this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
		});
	}

	ngOnDestroy() {
		this.cartStore.destroy();
	}
}
