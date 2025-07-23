import { inject } from '@angular/core';
import { LocalStorageService } from '../../core/services/local-storage.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';

interface BasketState {
	basketActiveId: number | null;
	sum: number | null;
}

export const BasketSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<BasketState>({
		basketActiveId: null,
		sum: null,
	}),
	withMethods(store => {
		const localStorageService = inject(LocalStorageService) as LocalStorageService;
		return {
			setBasketActiveId(id: number) {
				patchState(store, { basketActiveId: id });
				localStorageService.setItem('basketActiveId', id);
			},
			setSum(sum: number | null) {
				patchState(store, { sum });
			},
			syncFromLocalStorage() {
				const id = localStorageService.getItem('basketActiveId');
				patchState(store, { basketActiveId: id ? Number(id) : null });
			},
			initSumOnStartup(cartStore: CartStore) {
				const id = localStorageService.getItem('basketActiveId');
				if (id) {
					patchState(store, { basketActiveId: Number(id) });
					cartStore.loadOffersByBasketId(Number(id));
				}
			},
		};
	}),
);
