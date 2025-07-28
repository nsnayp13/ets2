import { Injectable, effect, inject } from '@angular/core';
import { CartStore } from './store/cart.store';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { SessionService } from '../../../core/services/session.service';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { BasketFacade } from '../../../shared/facades/basket.facade';

@Injectable({ providedIn: 'root' })
export class CartPageFacade {
	private readonly cartStore = inject(CartStore);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly sessionService = inject(SessionService);
	private readonly basketStore = inject(BasketStore);
	private readonly basketFacade = inject(BasketFacade);

	// basketActiveId — реактивный сигнал
	readonly basketActiveId = this.localStorageSyncService.basketActiveId;
	// offers — реактивный сигнал
	get offers() {
		return this.cartStore.offers;
	}
	// baskets — реактивный сигнал
	get baskets() {
		return this.basketStore.baskets;
	}

	constructor() {
		// Эффект на смену активной корзины
		effect(() => {
			this.sessionService.getSession();
			const basketId = Number(this.basketActiveId());
			this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
		});

		// Эффект на обновление корзины (добавление товара)
		effect(() => {
			this.basketFacade.basketUpdated();
			const basketId = Number(this.basketActiveId());
			this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
		});
	}

	destroy() {
		this.cartStore.destroy();
	}
}
