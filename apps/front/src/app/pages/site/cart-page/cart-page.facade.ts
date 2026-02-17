import { Injectable, effect, inject, computed } from '@angular/core';
import { BasketStore } from '../../../shared/store/basket-store.store';
import { BasketFacade } from '../../../shared/facades/basket.facade';
import { tap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class CartPageFacade {
	private readonly basketStore = inject(BasketStore);
	private readonly basketFacade = inject(BasketFacade);

	readonly basketActiveId = this.basketStore.basketActiveId;

	get offers() {
		return this.basketStore.offers;
	}

	// Сортировка для корзины
	readonly sortedOffers = computed(() => {
		const offers = this.offers();
		if (!offers || offers.length === 0) return [];

		return [...offers].sort((a, b) => {
			const rawSrokA = a.delivery?.srok;
			const rawSrokB = b.delivery?.srok;
			if (rawSrokA === 0 && rawSrokB !== 0) return -1;
			if (rawSrokB === 0 && rawSrokA !== 0) return 1;
			const srokA = rawSrokA ?? Number.MAX_SAFE_INTEGER;
			const srokB = rawSrokB ?? Number.MAX_SAFE_INTEGER;
			if (srokA !== srokB) return srokA - srokB;

			const priceA = a.prices?.price ?? Number.MAX_SAFE_INTEGER;
			const priceB = b.prices?.price ?? Number.MAX_SAFE_INTEGER;
			if (priceA !== priceB) return priceA - priceB;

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
			tap(async basket => {
				const id = Number(basket.id);
				await this.basketStore.reloadBaskets();
				if (!Number.isNaN(id)) {
					this.basketStore.setBasketActiveId(id);
				}
			}),
		);
	}

	constructor() {
		// При изменении корзины (add/remove) — перезагружаем корзины
		effect(() => {
			const updated = this.basketFacade.basketUpdated();
			if (updated > 0) {
				this.basketStore.reloadBaskets();
			}
		});
	}

	/** Перезагружает корзины */
	refreshOffers(): void {
		this.basketStore.reloadBaskets();
	}

	loadOffersByBasketId(basketId: number | null): void {
		if (basketId !== null && basketId !== undefined) {
			const id = Number(basketId);
			if (!Number.isNaN(id)) {
				this.basketStore.setBasketActiveId(id);
			}
		}
	}

	destroy(): void {}
}
