import { computed, inject, Injectable } from '@angular/core';
import {
	patchState,
	signalStore,
	withComputed,
	withHooks,
	withMethods,
	withState,
} from '@ngrx/signals';
import { CartItem, CartState } from './cart-models';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';

const STORAGE_KEY = 'cart_state';

@Injectable({ providedIn: 'root' })
export class CartStore extends signalStore(
	{ providedIn: 'root' },

	withDevtools('CartStore'),

	withState<CartState>(() => {
		const localStorageService = inject(LocalStorageService);

		const saved = localStorageService.getItem<CartState>(STORAGE_KEY);
		return saved ?? { items: [], totalPrice: 0 };
	}),

	withComputed(({ items }) => ({
		itemCount: computed(() => items().reduce((sum, i) => sum + i.quantity, 0)),
	})),

	withMethods(store => {
		const localStorageService = inject(LocalStorageService);

		function saveToStorage() {
			const state: CartState = {
				items: store.items(),
				totalPrice: store.totalPrice(),
			};
			localStorageService.setItem(STORAGE_KEY, JSON.stringify(state));
		}

		return {
			addItem(item: CartItem) {
				const items = store.items();
				const existing = items.find(i => i.productId === item.productId);
				let newItems: CartItem[];

				if (existing) {
					newItems = items.map(i =>
						i.productId === item.productId
							? { ...i, quantity: i.quantity + item.quantity }
							: i,
					);
				} else {
					newItems = [...items, item];
				}

				const newTotal = newItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

				updateState(store, '[Cart] добавление товара', {
					items: newItems,
					totalPrice: newTotal,
				});

				saveToStorage();
			},

			removeItem(productId: string) {
				const newItems = store.items().filter(i => i.productId !== productId);
				const newTotal = newItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

				updateState(store, '[Cart] удаление товара', {
					items: newItems,
					totalPrice: newTotal,
				});

				saveToStorage();
			},

			clearCart() {
				patchState(store, {
					items: [],
					totalPrice: 0,
				});

				saveToStorage();
			},
		};
	}),
	withHooks({
		onInit: () => {
			console.log('withHooks onInit');
		},
	}),
) {}
