import { Injectable, effect, inject, computed } from '@angular/core';
import { CartStore } from './store/cart.store';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { SessionService } from '../../../core/services/session.service';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { BasketFacade } from '../../../shared/facades/basket.facade';
import { tap } from 'rxjs/operators';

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

	// Сортировка для корзины: сначала по delivery.srok (0 — первые, затем по возрастанию),
	// затем по цене (возрастание). В качестве последнего tie-breaker — дата добавления.
	readonly sortedOffers = computed(() => {
		const offers = this.offers();
		if (!offers || offers.length === 0) return [];

		return [...offers].sort((a, b) => {
			// 1) delivery.srok: 0 всегда впереди, null/undefined — в конец
			const rawSrokA = a.delivery?.srok;
			const rawSrokB = b.delivery?.srok;
			if (rawSrokA === 0 && rawSrokB !== 0) return -1;
			if (rawSrokB === 0 && rawSrokA !== 0) return 1;
			const srokA = rawSrokA ?? Number.MAX_SAFE_INTEGER;
			const srokB = rawSrokB ?? Number.MAX_SAFE_INTEGER;
			if (srokA !== srokB) return srokA - srokB;

			// 2) price: меньше — лучше
			const priceA = a.prices?.price ?? Number.MAX_SAFE_INTEGER;
			const priceB = b.prices?.price ?? Number.MAX_SAFE_INTEGER;
			if (priceA !== priceB) return priceA - priceB;

			// 3) tie-breaker: дата добавления (старее — выше)
			const dateA = a.basketItem?.dateCreate
				? new Date(a.basketItem.dateCreate).getTime()
				: 0;
			const dateB = b.basketItem?.dateCreate
				? new Date(b.basketItem.dateCreate).getTime()
				: 0;
			return dateA - dateB;
		});
	});

	get baskets() {
		return this.basketStore.baskets;
	}

	createBasket(title: string, visible: boolean) {
		return this.basketFacade.createBasket({ title, visible }).pipe(
			tap(basket => {
				const id = Number(basket.id);
				if (!Number.isNaN(id)) {
					this.localStorageSyncService.setBasketActiveId(id);
					this.sessionService.updateCurrentUserBasketActiveId(id);
					this.cartStore.loadOffersByBasketId(id);
				}
				this.basketStore.loadBaskets();
			}),
		);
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
