import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { ProductOffer, ProductSearch } from '@common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { OffersService } from '../../pages/site/offers-page/services/offers.service';
import { BasketStore } from '../store/basket-store.store';
import { BootstrapService } from '../../core/services/bootstrap.service';
import { AccountSignalStore } from '../signal-store/account.signal-store';
import { catchError, concatMap } from 'rxjs/operators';
import { of } from 'rxjs';

interface OffersState {
	productOffer: ProductOffer | null;
	productSearch: ProductSearch[];
	error: string | null;
	loading: boolean;
	lastRequest: {
		productId: string;
		hitId: string;
		basketId: string;
	} | null;
	accountChangeCount: number;
}

export const OffersStore = signalStore(
	{ providedIn: 'root' },

	withState<OffersState>({
		productOffer: null,
		productSearch: [],
		error: null,
		loading: false,
		lastRequest: null,
		accountChangeCount: 0,
	}),

	withDevtools('OffersStore'),

	withComputed(({ productOffer, productSearch, error, loading }) => ({
		// Вычисляемые свойства для удобства использования
		hasOffers: computed(() => (productOffer()?.offers?.length ?? 0) > 0),
		hasImages: computed(() => (productOffer()?.images?.length ?? 0) > 0),
		hasKits: computed(() => (productOffer()?.kits?.length ?? 0) > 0),
		hasAlternatives: computed(() => (productOffer()?.alternatives?.length ?? 0) > 0),
		hasAssociated: computed(() => (productOffer()?.associated?.length ?? 0) > 0),
		hasComplexReplaces: computed(() => (productOffer()?.complexReplaces?.length ?? 0) > 0),

		// Статус загрузки
		isLoading: computed(() => loading()),
		hasError: computed(() => !!error()),

		// Данные для UI
		offersCount: computed(() => productOffer()?.offers?.length ?? 0),
		imagesCount: computed(() => productOffer()?.images?.length ?? 0),
		kitsCount: computed(() => productOffer()?.kits?.length ?? 0),

		// Основной продукт
		currentProduct: computed(() => productOffer()?.product ?? null),

		// Поисковые результаты
		searchResultsCount: computed(() => productSearch().length),
		hasSearchResults: computed(() => productSearch().length > 0),
	})),

	withMethods(store => {
		const offersService = inject(OffersService);
		const basketStore = inject(BasketStore);
		const bootstrapService = inject(BootstrapService);
		const accountStore = inject(AccountSignalStore);

		return {
			searchByOem(oem: string, type = 0) {
				// Не делаем запрос пока приложение не готово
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
						concatMap((products: ProductSearch[]) => {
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
								productSearch: products,
							});

							return offersService.getProductOfferList(productId, hitId, basketId);
						}),
						catchError(error => {
							let errorMessage = 'Произошла ошибка при поиске товара';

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
								productOffer: null,
							});

							return of(null);
						}),
					)
					.subscribe(result => {
						if (result) {
							updateState(store, '[Offers] Search By OEM Success', {
								productOffer: result,
								loading: false,
								error: null,
							});
						}
					});
			},

			loadByIds(productId: string, hitId: string, basketId?: string) {
				// Не делаем запрос пока приложение не готово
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
					.getProductOfferList(productId, hitId, effectiveBasketId)
					.pipe(
						catchError(error => {
							let errorMessage = 'Произошла ошибка при загрузке данных товара';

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
								productOffer: null,
							});

							return of(null);
						}),
					)
					.subscribe(result => {
						if (result) {
							updateState(store, '[Offers] Load By IDs Success', {
								productOffer: result,
								loading: false,
								error: null,
							});
						}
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
					productOffer: null,
					productSearch: [],
					error: null,
					loading: false,
					lastRequest: null,
				});
			},

			// Установка поисковых результатов
			setProductSearch(products: ProductSearch[]) {
				patchState(store, { productSearch: products });
			},

			// Обработка смены аккаунта
			onAccountChange(oemCode?: string) {
				updateState(store, '[Offers] Account Change', {
					productOffer: null,
					productSearch: [],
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
					productOffer: null,
					productSearch: [],
					lastRequest: null,
					error: null,
					loading: false,
				});
			},
		};
	}),
);
