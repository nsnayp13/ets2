import { inject } from '@angular/core';
import { LocalStorageService } from '../../core/services/local-storage.service';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

interface BasketState {
	basketActiveId: number | null;
}

export const BasketSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<BasketState>({
		basketActiveId: null,
	}),
	withMethods(store => {
		const localStorageService = inject(LocalStorageService) as LocalStorageService;
		return {
			setBasketActiveId(id: number) {
				patchState(store, { basketActiveId: id });
				localStorageService.setItem('basketActiveId', id);
			},
			syncFromLocalStorage() {
				const id = localStorageService.getItem('basketActiveId');
				patchState(store, { basketActiveId: id ? Number(id) : null });
			},
		};
	}),
);
