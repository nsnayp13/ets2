import { Injectable, effect, inject, computed } from '@angular/core';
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

	readonly basketActiveId = this.localStorageSyncService.basketActiveId;

	get offers() {
		return this.cartStore.offers;
	}

	// Сортировка offers по дате добавления для страницы корзины
	readonly sortedOffers = computed(() => {
		const offers = this.offers();
		if (!offers || offers.length === 0) return [];

		// Сортируем по дате добавления (самые старые сначала, новые в конец)
		return [...offers].sort((a, b) => {
			const dateA = a.basketItem?.dateCreate
				? new Date(a.basketItem.dateCreate).getTime()
				: 0;
			const dateB = b.basketItem?.dateCreate
				? new Date(b.basketItem.dateCreate).getTime()
				: 0;
			return dateA - dateB; // По возрастанию (старые сначала, новые в конец)
		});
	});

	get baskets() {
		return this.basketStore.baskets;
	}

	constructor() {
		effect(() => {
			this.sessionService.getSession();
			const rawId = this.sessionService.getSession()?.basketActiveId ?? this.basketActiveId();
			const basketId = Number(rawId);
			this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
		});

		effect(() => {
			this.basketFacade.basketUpdated(); // Listen to basket updates
			const rawId = this.sessionService.getSession()?.basketActiveId ?? this.basketActiveId();
			const basketId = Number(rawId);
			this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
		});
	}

	refreshOffers(): void {
		const basketId = Number(this.basketActiveId());
		this.cartStore.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
	}

	loadOffersByBasketId(basketId: number | null): void {
		const id = Number(basketId);
		this.cartStore.loadOffersByBasketId(Number.isNaN(id) ? null : id);
	}

	destroy() {
		this.cartStore.destroy();
	}
}
