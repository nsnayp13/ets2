import { inject } from '@angular/core';
import { LocalStorageService } from '../../core/services/local-storage.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';

interface BasketState {
	basketActiveId: number | null;
	sum: number | null;
}

const SUM_KEY = 'basketSum';

export const BasketSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<BasketState>({
		basketActiveId: null,
		sum: null,
	}),
	withMethods(store => {
		const localStorageService = inject(LocalStorageService) as LocalStorageService;
		// Инициализация sum из localStorage при старте
		const sumFromStorage = localStorageService.getItem(SUM_KEY);
		if (sumFromStorage !== null && !isNaN(Number(sumFromStorage))) {
			patchState(store, { sum: Number(sumFromStorage) });
		}
		return {
			setBasketActiveId(id: number) {
				patchState(store, { basketActiveId: id });
				localStorageService.setItem('basketActiveId', id);
			},
			setSum(sum: number | null) {
				patchState(store, { sum });
				localStorageService.setItem(SUM_KEY, sum);
			},
			syncFromLocalStorage() {
				const id = localStorageService.getItem('basketActiveId');
				patchState(store, { basketActiveId: id ? Number(id) : null });
				const sum = localStorageService.getItem(SUM_KEY);
				patchState(store, {
					sum: sum !== null && !isNaN(Number(sum)) ? Number(sum) : null,
				});
			},
			initSumOnStartup(cartStore: CartStore) {
				const id = localStorageService.getItem('basketActiveId');
				if (id) {
					patchState(store, { basketActiveId: Number(id) });
					cartStore.loadOffersByBasketId(Number(id));
				}
				const sum = localStorageService.getItem(SUM_KEY);
				if (sum !== null && !isNaN(Number(sum))) {
					patchState(store, { sum: Number(sum) });
				}
			},
		};
	}),
);
