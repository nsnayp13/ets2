import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { OfferCalculated } from '@common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { OffersService } from '../../pages/site/offers-page/services/offers.service';
import { BasketStore } from '../store/basket-store.store';
import { BootstrapService } from '../../core/services/bootstrap.service';
import { AccountSignalStore } from '../signal-store/account.signal-store';
import { catchError, concatMap } from 'rxjs/operators';
import { of } from 'rxjs';

interface OffersOnlyState {
	offers: OfferCalculated[];
	error: string | null;
	loading: boolean;
	lastRequest: {
		productId: string;
		hitId: string;
		basketId: string;
	} | null;
}

export const OffersOnlyStore = signalStore(
	{ providedIn: 'root' },

	withState<OffersOnlyState>({
		offers: [],
		error: null,
		loading: false,
		lastRequest: null,
	}),

	withDevtools('OffersOnlyStore'),

	withComputed(({ offers, error, loading }) => ({
		// Вычисляемые свойства для удобства использования
		hasOffers: computed(() => offers().length > 0),
		offersCount: computed(() => offers().length),

		// Статус загрузки
		isLoading: computed(() => loading()),
		hasError: computed(() => !!error()),
	})),

	withMethods(store => {
		const offersService = inject(OffersService);
		const basketStore = inject(BasketStore);
		const bootstrapService = inject(BootstrapService);
		const accountStore = inject(AccountSignalStore);

		return {
			searchByOem(oem: string, type = 0) {
				if (!bootstrapService.ready() || !accountStore.accountDetail()) {
					updateState(store, '[Offers] Search By OEM Error', {
						error: 'Данные ещё загружаются',
						loading: false,
					});
					return;
				}

				const resolvedBasketId = basketStore.basketActiveId();
				if (!resolvedBasketId || resolvedBasketId.toString().trim() === '') {
					updateState(store, '[Offers] Search By OEM Error', {
						error: 'Не выбрана корзина',
						loading: false,
					});
					return;
				}

				updateState(store, '[Offers] Search By OEM', { loading: true, error: null });

				offersService
					.getProductSearch(oem, type)
					.pipe(
						concatMap(products => {
							const first = products?.[0];
							if (!first) {
								throw new Error('Товар не найден');
							}

							const productId = String(first.id);
							const hitId = String(first.hitId);
							const basketId = String(resolvedBasketId);

							// Сохраняем контекст последнего запроса
							patchState(store, {
								lastRequest: { productId, hitId, basketId },
							});

							return offersService.getOffers(productId, hitId, basketId);
						}),
						catchError(error => {
							let errorMessage = 'Произошла ошибка при поиске предложений';

							if (error?.message?.includes('Hit limit out of available range')) {
								errorMessage =
									'Лимит в поиске превышен. Обратитесь к администратору.';
							} else if (error?.message?.includes('Account has no access')) {
								errorMessage =
									'Нет доступа к предложениям, обратитесь к администратору';
							} else if (error?.message) {
								errorMessage = error.message;
							}

							updateState(store, '[Offers] Search By OEM Error', {
								error: errorMessage,
								loading: false,
								offers: [],
							});

							return of([]);
						}),
					)
					.subscribe(result => {
						updateState(store, '[Offers] Search By OEM Success', {
							offers: result || [],
							loading: false,
							error: null,
						});
					});
			},

			loadByIds(productId: string, hitId: string, basketId?: string) {
				if (!bootstrapService.ready() || !accountStore.accountDetail()) {
					updateState(store, '[Offers] Load By IDs Error', {
						error: 'Данные ещё загружаются',
						loading: false,
					});
					return;
				}

				const resolvedBasketId = basketStore.basketActiveId();
				if (!resolvedBasketId || resolvedBasketId.toString().trim() === '') {
					updateState(store, '[Offers] Load By IDs Error', {
						error: 'Не выбрана корзина',
						loading: false,
					});
					return;
				}

				const effectiveBasketId = String(basketId ?? resolvedBasketId);

				updateState(store, '[Offers] Load By IDs', {
					loading: true,
					error: null,
					lastRequest: { productId, hitId, basketId: effectiveBasketId },
				});

				offersService
					.getOffers(productId, hitId, effectiveBasketId)
					.pipe(
						catchError(error => {
							let errorMessage = 'Произошла ошибка при загрузке предложений';

							if (error?.message?.includes('Hit limit out of available range')) {
								errorMessage =
									'Лимит в поиске превышен. Обратитесь к администратору.';
							} else if (error?.message?.includes('Account has no access')) {
								errorMessage =
									'Нет доступа к предложениям, обратитесь к администратору';
							} else if (error?.message) {
								errorMessage = error.message;
							}

							updateState(store, '[Offers] Load By IDs Error', {
								error: errorMessage,
								loading: false,
								offers: [],
							});

							return of([]);
						}),
					)
					.subscribe(result => {
						updateState(store, '[Offers] Load By IDs Success', {
							offers: result || [],
							loading: false,
							error: null,
						});
					});
			},

			// Обновление данных
			refresh() {
				const lastRequest = store.lastRequest();
				if (!lastRequest) {
					updateState(store, '[Offers] Refresh Error', {
						error: 'Нет данных для обновления',
						loading: false,
					});
					return;
				}

				const { productId, hitId, basketId } = lastRequest;
				this.loadByIds(productId, hitId, basketId);
			},

			// Очистка ошибок
			clearError() {
				patchState(store, { error: null });
			},

			// Очистка всех данных
			clear() {
				updateState(store, '[Offers] Clear', {
					offers: [],
					error: null,
					loading: false,
					lastRequest: null,
				});
			},

			// Обработка смены аккаунта
			onAccountChange(oemCode?: string) {
				updateState(store, '[Offers] Account Change', {
					offers: [],
					lastRequest: null,
					error: null,
					loading: false,
				});

				if (oemCode) {
					this.searchByOem(oemCode);
				}
			},

			// Обработка восстановления сессии
			onSessionRestore() {
				updateState(store, '[Offers] Session Restore', {
					offers: [],
					lastRequest: null,
					error: null,
					loading: false,
				});
			},
		};
	}),
);
