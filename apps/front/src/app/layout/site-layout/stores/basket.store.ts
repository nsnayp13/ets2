import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import {
	BasketModel,
	BasketItemAddedOutput,
	BasketItemRemovedOutput,
	BasketItemUpdatedOutput,
	OfferCalculated,
} from '../../../../../../common/back-gql/graphql';
import { AccountKey } from '../../models';
import { AccountStore } from './account.store';
import { AccountPersistenceService } from '../services';
import {
	GET_BASKETS,
	CREATE_BASKET,
	ADD_ITEM_TO_BASKET,
	REMOVE_ITEM_FROM_BASKET,
	UPDATE_BASKET_ITEM,
	BASKET_DELETE,
} from '../graphql';
import { LoggerService } from '../../../core/services/logger.service';

const WIRKSAM_BRAND_CODE = 'wirksam';

/** Выбор сувенира Wirksam для корзины (только в сторе, без сохранения на бэк). */
export interface SouvenirSelection {
	loyaltyProductName: string;
	paramId: string;
	paramValue: string | null;
	basketProgramMinSum: number;
	imagePath: string | null;
	srok: number; // срок доставки в днях
}

/** Выбор товара за баллы для корзины (только в сторе). */
export interface LoyaltyProductSelection {
	loyaltyProductName: string;
	paramId: string;
	paramValue: string | null;
	price: number; // цена в баллах
	qty: number;
	imagePath: string | null;
	srok: number; // срок доставки в днях
}

/**
 * BasketStore — уровень SiteLayout.
 *
 * Ответственность:
 * - активная корзина текущего account
 * - статус загрузки корзины
 * - производные данные (сумма, кол-во товаров)
 * - выбор сувенира Wirksam по корзине (только в сторе + localStorage), с проверкой по сумме Wirksam
 *
 * Ключевая модель:
 * - реактивно подписан на AccountStore
 * - загрузка корзин происходит ТОЛЬКО когда установлен account
 * - при смене account: старая корзина сбрасывается, загружается новый список
 * - выбор активной корзины: localStorage → первая из списка
 *
 * Предоставляется на уровне SiteLayout компонента.
 */
@Injectable()
export class BasketStore {
	private readonly accountStore = inject(AccountStore);
	private readonly persistence = inject(AccountPersistenceService);
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	// ── State ──────────────────────────────────────────────
	private readonly _baskets = signal<BasketModel[]>([]);
	private readonly _activeBasket = signal<BasketModel | null>(null);
	private readonly _loading = signal(false);
	private readonly _error = signal<string | null>(null);
	/** Выбор сувенира по id корзины (ключ — String(basketId)). */
	private readonly _souvenirByBasketId = signal<Record<string, SouvenirSelection>>({});
	/** Товары за баллы по id корзины (ключ — String(basketId)). */
	private readonly _loyaltyProductsByBasketId = signal<
		Record<string, LoyaltyProductSelection[]>
	>({});

	// ── Selectors ──────────────────────────────────────────
	readonly baskets = this._baskets.asReadonly();
	readonly activeBasket = this._activeBasket.asReadonly();
	readonly loading = this._loading.asReadonly();
	readonly error = this._error.asReadonly();

	/** Есть ли загруженная активная корзина. */
	readonly hasActiveBasket = computed(() => !!this._activeBasket());

	/** ID активной корзины. */
	readonly activeBasketId = computed(() => this._activeBasket()?.id ?? null);

	/** Название активной корзины. */
	readonly activeBasketTitle = computed(() => this._activeBasket()?.title ?? null);

	/** Сумма активной корзины (из BasketModel.sum). */
	readonly activeBasketSum = computed(() => this._activeBasket()?.sum ?? 0);

	/** Сумма по товарам бренда Wirksam в активной корзине. */
	readonly sumWirksamForActiveBasket = computed(() => {
		const basket = this._activeBasket();
		if (!basket?.offers?.length) return 0;
		return basket.offers
			.filter(o => (o.brand ?? '').toLowerCase() === WIRKSAM_BRAND_CODE)
			.reduce((acc, o) => acc + (Number(o.basketItem?.sum) || 0), 0);
	});

	/** Выбранный сувенир для активной корзины; null, если не выбран или сумма Wirksam уже не подходит. */
	readonly selectedSouvenirForActiveBasket = computed(() => {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return null;
		const sumWirksam = this.sumWirksamForActiveBasket();
		const selection = this._souvenirByBasketId()[String(basketId)];
		if (!selection) return null;
		if (sumWirksam < selection.basketProgramMinSum) return null;
		return selection;
	});

	/** Товары за баллы для активной корзины. */
	readonly selectedLoyaltyProductsForActiveBasket = computed(() => {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return [];
		return this._loyaltyProductsByBasketId()[String(basketId)] ?? [];
	});

	/** Сумма баллов по выбранным товарам за баллы в активной корзине. */
	readonly usedPointsForActiveBasket = computed(() => {
		return this.selectedLoyaltyProductsForActiveBasket().reduce(
			(acc, p) => acc + p.price * p.qty,
			0,
		);
	});

	/** Количество офферов (товаров) в активной корзине. */
	readonly totalItems = computed(() => {
		const basket = this._activeBasket();
		if (!basket) return 0;
		return basket.offers?.length ?? 0;
	});

	/** Корзина и аккаунт полностью загружены и готовы. */
	readonly isReady = computed(
		() => this.accountStore.hasAccount() && this.hasActiveBasket() && !this._loading(),
	);

	constructor() {
		// Реактивная подписка на смену account (только в браузере)
		if (this.isBrowser) {
			effect(() => {
				const detail = this.accountStore.accountDetail();
				const accountKey = this.accountStore.accountKey();

				if (detail && accountKey) {
					this.loadBasketsForAccount(accountKey);
				} else {
					this.clear();
				}
			});

			// Сброс выбора сувенира, если сумма Wirksam в активной корзине перестала подходить
			effect(() => {
				const basketId = this._activeBasket()?.id;
				const sumWirksam = this.sumWirksamForActiveBasket();
				const byBasket = this._souvenirByBasketId();
				if (basketId == null) return;
				const selection = byBasket[String(basketId)];
				if (!selection || sumWirksam >= selection.basketProgramMinSum) return;
				const next = { ...byBasket };
				delete next[String(basketId)];
				this._souvenirByBasketId.set(next);
			});
		}
	}

	// ── Actions ────────────────────────────────────────────

	/**
	 * Выбирает активную корзину вручную (например, из UI).
	 * Записывает выбор в localStorage и восстанавливает выбор сувенира для этой корзины.
	 */
	selectBasket(basket: BasketModel): void {
		const accountKey = this.accountStore.accountKey();
		if (!accountKey) return;

		this._activeBasket.set(basket);
		this.persistence.setBasketIdForAccount(accountKey, String(basket.id));
	}

	/**
	 * Устанавливает выбранный сувенир для активной корзины (только в памяти, до перезагрузки).
	 */
	setSouvenirSelection(selection: SouvenirSelection | null): void {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return;

		const key = String(basketId);
		const next = { ...this._souvenirByBasketId() };
		if (selection == null) {
			delete next[key];
		} else {
			next[key] = selection;
		}
		this._souvenirByBasketId.set(next);
	}

	/**
	 * Снимает выбор сувенира для активной корзины.
	 */
	clearSouvenirSelection(): void {
		this.setSouvenirSelection(null);
	}

	/**
	 * Добавляет товар за баллы в активную корзину (только в сторе).
	 */
	addLoyaltyProduct(selection: LoyaltyProductSelection): void {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return;

		const key = String(basketId);
		const list = this._loyaltyProductsByBasketId()[key] ?? [];
		const existingIdx = list.findIndex(p => p.paramId === selection.paramId);
		let next: LoyaltyProductSelection[];
		if (existingIdx >= 0) {
			const existing = list[existingIdx];
			next = list.map((p, i) =>
				i === existingIdx
					? { ...p, qty: p.qty + selection.qty, srok: selection.srok }
					: p,
			);
		} else {
			next = [...list, selection];
		}
		this._loyaltyProductsByBasketId.update(m => ({ ...m, [key]: next }));
	}

	/**
	 * Удаляет товар за баллы из активной корзины.
	 */
	removeLoyaltyProduct(paramId: string): void {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return;

		const key = String(basketId);
		const list = this._loyaltyProductsByBasketId()[key] ?? [];
		const next = list.filter(p => p.paramId !== paramId);
		this._loyaltyProductsByBasketId.update(m => ({
			...m,
			[key]: next.length ? next : [],
		}));
	}

	/**
	 * Обновляет количество товара за баллы. При qty <= 0 — удаляет позицию.
	 */
	updateLoyaltyProductQty(paramId: string, qty: number): void {
		const basketId = this._activeBasket()?.id;
		if (basketId == null) return;

		const key = String(basketId);
		const list = this._loyaltyProductsByBasketId()[key] ?? [];
		if (qty <= 0) {
			this.removeLoyaltyProduct(paramId);
			return;
		}
		const next = list.map(p =>
			p.paramId === paramId ? { ...p, qty } : p,
		);
		this._loyaltyProductsByBasketId.update(m => ({ ...m, [key]: next }));
	}

	/**
	 * Создаёт новую корзину, перезагружает список и делает её активной.
	 */
	async createBasket(title: string): Promise<void> {
		const accountKey = this.accountStore.accountKey();
		if (!accountKey) return;

		this.logger.info('[BasketStore] Creating basket:', title);

		const result$ = this.apollo
			.mutate<{ createBasket: BasketModel }>({
				mutation: CREATE_BASKET,
				variables: { title, visible: true },
			})
			.pipe(map(result => result.data?.createBasket ?? null));

		const created = await firstValueFrom(result$);
		if (!created) return;

		// Перезагружаем все корзины с бека
		const baskets = await this.fetchBaskets();
		this._baskets.set(baskets);

		// Делаем новую активной
		const newActive = baskets.find(b => String(b.id) === String(created.id)) ?? created;
		this._activeBasket.set(newActive);
		this.persistence.setBasketIdForAccount(accountKey, String(newActive.id));
	}

	/**
	 * Добавляет позицию в активную корзину.
	 * Оптимистичное добавление: при передаче offer сразу показываем в корзине, при ошибке — откат.
	 */
	async addItemToBasket(params: {
		offerId: number;
		hitId: number;
		qty: number;
		price: number;
		avia?: boolean;
		/** Оффер для оптимистичного отображения (со страницы офферов). */
		offer?: OfferCalculated;
	}): Promise<boolean> {
		const basketId = this._activeBasket()?.id;
		if (!basketId) {
			this.logger.warn('[BasketStore] addItemToBasket: нет активной корзины');
			return false;
		}

		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();

		if (params.offer) {
			const addToBasket = (basket: BasketModel): BasketModel => {
				const offers = basket.offers ?? [];
				const existingIdx = offers.findIndex(o => o.id === params.offerId);
				const newItemSum = params.price * params.qty;
				let nextOffers: OfferCalculated[];
				if (existingIdx >= 0) {
					const existing = offers[existingIdx];
					const prevQty = existing.basketItem?.quantity ?? 0;
					const prevSum = Number(existing.basketItem?.sum ?? 0);
					nextOffers = offers.map((o, i) =>
						i !== existingIdx
							? o
							: {
									...o,
									basketItem: {
										...o.basketItem,
										id: o.basketItem?.id ?? 0,
										quantity: prevQty + params.qty,
										price: params.price,
										sum: prevSum + newItemSum,
										avia: params.avia ?? o.basketItem?.avia ?? false,
									},
								},
					);
				} else {
					const offer = params.offer;
					nextOffers = [
						...offers,
						{
							...offer,
							basketItem: {
								id: 0,
								quantity: params.qty,
								price: params.price,
								sum: newItemSum,
								avia: params.avia ?? false,
							},
						} as OfferCalculated,
					];
				}
				const sum = this.computeBasketSum(nextOffers);
				return { ...basket, offers: nextOffers, sum };
			};
			this._activeBasket.set(prevActive ? addToBasket(prevActive) : null);
			this._baskets.set(prevBaskets.map(b => (b.id === basketId ? addToBasket(b) : b)));
		}

		try {
			const result$ = this.apollo
				.mutate<{ basketAddItem: { id: string } }>({
					mutation: ADD_ITEM_TO_BASKET,
					variables: {
						basketId: Number(basketId),
						offerId: params.offerId,
						hitId: params.hitId,
						qty: params.qty,
						price: params.price,
						avia: params.avia ?? false,
					},
					fetchPolicy: 'network-only',
				})
				.pipe(map(res => !!res.data?.basketAddItem?.id));

			const success = await firstValueFrom(result$);
			if (success) {
				return true;
			}
		} catch (err) {
			this.logger.error('[BasketStore] addItemToBasket error', err);
		}
		if (params.offer) {
			this._baskets.set(prevBaskets);
			this._activeBasket.set(prevActive);
		}
		return false;
	}

	/**
	 * Обновляет позицию в корзине по basket item id (количество, цена, авиа).
	 * При qty <= 0 бэкенд удаляет позицию (возвращает null).
	 * Оптимистичное обновление: сразу меняем UI, при ошибке — откат.
	 */
	async updateBasketItem(params: {
		itemId: number;
		price: number;
		qty: number;
		avia?: boolean;
	}): Promise<boolean> {
		const basketId = this._activeBasket()?.id;
		if (!basketId) return false;

		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();

		const applyUpdate = (basket: BasketModel): BasketModel => {
			const offers = basket.offers ?? [];
			if (params.qty <= 0) {
				const nextOffers = offers.filter(o => o.basketItem?.id !== params.itemId);
				const sum = this.computeBasketSum(nextOffers);
				return { ...basket, offers: nextOffers, sum };
			}
			const newSum = params.price * params.qty;
			const nextOffers = offers.map(o => {
				if (o.basketItem?.id !== params.itemId) return o;
				return {
					...o,
					basketItem: {
						...o.basketItem,
						id: o.basketItem.id,
						quantity: params.qty,
						price: params.price,
						sum: newSum,
						avia: params.avia ?? o.basketItem?.avia ?? false,
					},
				};
			});
			const sum = this.computeBasketSum(nextOffers);
			return { ...basket, offers: nextOffers, sum };
		};

		this._activeBasket.set(prevActive ? applyUpdate(prevActive) : null);
		this._baskets.set(prevBaskets.map(b => (b.id === basketId ? applyUpdate(b) : b)));

		try {
			const result$ = this.apollo
				.mutate<{ basketUpdateItem: { id: number } | null }>({
					mutation: UPDATE_BASKET_ITEM,
					variables: {
						itemId: params.itemId,
						price: params.price,
						qty: params.qty,
						avia: params.avia,
					},
					fetchPolicy: 'network-only',
				})
				.pipe(map(res => res.data?.basketUpdateItem !== undefined));

			const success = await firstValueFrom(result$);
			if (success) {
				return true;
			}
		} catch (err) {
			this.logger.error('[BasketStore] updateBasketItem error', err);
		}
		this._baskets.set(prevBaskets);
		this._activeBasket.set(prevActive);
		return false;
	}

	/**
	 * Удаляет позицию из активной корзины по offerId (или по офферу).
	 * Позитивное (оптимистичное) удаление: сразу убираем из UI, затем запрос на бэк; при ошибке — откат.
	 */
	async removeItemFromBasket(offerIdOrOffer: number | OfferCalculated): Promise<boolean> {
		const offerIdNum = typeof offerIdOrOffer === 'number' ? offerIdOrOffer : offerIdOrOffer.id;

		const basketId = this._activeBasket()?.id;
		if (!basketId) return false;
		if (!Number.isFinite(offerIdNum)) {
			this.logger.warn(
				'[BasketStore] removeItemFromBasket: неверный offerId',
				offerIdOrOffer,
			);
			return false;
		}

		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();

		// Оптимистичное обновление: убираем позицию и пересчитываем сумму
		const removeFromBasket = (basket: BasketModel): BasketModel => {
			const nextOffers = (basket.offers ?? []).filter(o => Number(o.id) !== offerIdNum);
			const sum = this.computeBasketSum(nextOffers);
			return { ...basket, offers: nextOffers, sum };
		};
		this._activeBasket.set(prevActive ? removeFromBasket(prevActive) : null);
		this._baskets.set(
			prevBaskets.map(b => (Number(b.id) === Number(basketId) ? removeFromBasket(b) : b)),
		);

		try {
			const result$ = this.apollo
				.mutate<{ basketRemoveItem: boolean }>({
					mutation: REMOVE_ITEM_FROM_BASKET,
					variables: { basketId: Number(basketId), offerId: offerIdNum },
					fetchPolicy: 'network-only',
				})
				.pipe(map(res => res.data?.basketRemoveItem === true));

			const success = await firstValueFrom(result$);
			if (success) {
				return true;
			}
		} catch (err) {
			this.logger.error('[BasketStore] removeItemFromBasket error', err);
			this._baskets.set(prevBaskets);
			this._activeBasket.set(prevActive);
			return false;
		}

		this._baskets.set(prevBaskets);
		this._activeBasket.set(prevActive);
		return false;
	}

	/**
	 * Применяет событие добавления товара из подписки. Единственный источник правды — payload.offer.
	 * Если оффер уже есть (оптимистичное добавление) — заменяем его на полный offer из payload.
	 * Если нет — добавляем payload.offer в список. Без refetch.
	 */
	applyBasketItemAdded(payload: BasketItemAddedOutput): void {
		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();
		const basket = prevBaskets.find(b => Number(b.id) === payload.basketId);
		if (!basket) return;

		const offers = basket.offers ?? [];
		const offerId = Number(payload.offer.id);
		const existingIdx = offers.findIndex(o => Number(o.id) === offerId);
		const nextOffers =
			existingIdx >= 0
				? offers.map((o, i) => (i === existingIdx ? payload.offer : o))
				: [...offers, payload.offer];
		const sum = this.computeBasketSum(nextOffers);
		const updatedBasket = { ...basket, offers: nextOffers, sum };
		this._baskets.set(
			prevBaskets.map(b => (Number(b.id) === payload.basketId ? updatedBasket : b)),
		);
		if (prevActive && Number(prevActive.id) === payload.basketId) {
			this._activeBasket.set(updatedBasket);
		}
	}

	/**
	 * Применяет событие удаления товара из подписки. Используем basketId и offerId из payload.
	 */
	applyBasketItemRemoved(payload: BasketItemRemovedOutput): void {
		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();
		const removeFromBasket = (basket: BasketModel): BasketModel => ({
			...basket,
			offers: (basket.offers ?? []).filter(o => Number(o.id) !== Number(payload.offerId)),
		});
		const updateSum = (basket: BasketModel): BasketModel => {
			const offers = basket.offers ?? [];
			const sum = this.computeBasketSum(offers);
			return { ...basket, sum };
		};
		const updated = prevBaskets.map(b =>
			Number(b.id) === payload.basketId ? updateSum(removeFromBasket(b)) : b,
		);
		this._baskets.set(updated);
		if (prevActive && Number(prevActive.id) === payload.basketId) {
			this._activeBasket.set(updated.find(b => Number(b.id) === payload.basketId) ?? null);
		}
	}

	/**
	 * Применяет событие обновления товара из подписки. Заменяем оффер на payload.offer.
	 */
	applyBasketItemUpdated(payload: BasketItemUpdatedOutput): void {
		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();
		const basket = prevBaskets.find(b => Number(b.id) === payload.basketId);
		if (!basket) return;

		const offers = basket.offers ?? [];
		const offerId = Number(payload.offer.id);
		const nextOffers = offers.map(o => (Number(o.id) === offerId ? payload.offer : o));
		const sum = this.computeBasketSum(nextOffers);
		const updatedBasket = { ...basket, offers: nextOffers, sum };
		this._baskets.set(
			prevBaskets.map(b => (Number(b.id) === payload.basketId ? updatedBasket : b)),
		);
		if (prevActive && Number(prevActive.id) === payload.basketId) {
			this._activeBasket.set(updatedBasket);
		}
	}

	/**
	 * Применяет событие добавления корзины из подписки. Добавляем новую корзину в список.
	 */
	applyBasketAdded(payload: { accountId: number; basket: BasketModel }): void {
		const prevBaskets = this._baskets();
		if (prevBaskets.some(b => Number(b.id) === Number(payload.basket.id))) return;
		this._baskets.set([...prevBaskets, payload.basket]);
	}

	/**
	 * Применяет событие удаления корзины из подписки.
	 * Убираем корзину из списка. Если удалённая корзина была активной — fallback на первую или null.
	 */
	applyBasketRemoved(payload: { accountId: number; basketId: number }): void {
		const prevBaskets = this._baskets();
		const prevActive = this._activeBasket();
		const removedWasActive = prevActive && Number(prevActive.id) === payload.basketId;

		const nextBaskets = prevBaskets.filter(b => Number(b.id) !== payload.basketId);
		this._baskets.set(nextBaskets);

		// Удаляем выбор сувенира и товаров за баллы для удалённой корзины
		const key = String(payload.basketId);
		const byBasket = this._souvenirByBasketId();
		if (key in byBasket) {
			const next = { ...byBasket };
			delete next[key];
			this._souvenirByBasketId.set(next);
		}
		const loyaltyByBasket = this._loyaltyProductsByBasketId();
		if (key in loyaltyByBasket) {
			const next = { ...loyaltyByBasket };
			delete next[key];
			this._loyaltyProductsByBasketId.set(next);
		}

		if (removedWasActive) {
			const nextActive = nextBaskets[0] ?? null;
			this._activeBasket.set(nextActive);
			const accountKey = this.accountStore.accountKey();
			if (accountKey) {
				if (nextActive) {
					this.persistence.setBasketIdForAccount(accountKey, String(nextActive.id));
				} else {
					this.persistence.removeBasketIdForAccount(accountKey);
				}
			}
		}
	}

	/**
	 * Удаляет активную корзину. При успехе — fallback на первую или null.
	 */
	async deleteBasket(basketId: number): Promise<boolean> {
		const accountKey = this.accountStore.accountKey();
		if (!accountKey) return false;

		try {
			const result$ = this.apollo
				.mutate<{ basketDelete: boolean }>({
					mutation: BASKET_DELETE,
					variables: { basketId },
					fetchPolicy: 'network-only',
				})
				.pipe(map(res => res.data?.basketDelete === true));

			const success = await firstValueFrom(result$);
			if (success) {
				this.applyBasketRemoved({
					accountId: this.accountStore.accountId() ?? 0,
					basketId,
				});
				if (this._baskets().length === 0) {
					await this.refreshBaskets();
					return this._baskets().length > 0;
				}
				return true;
			}
		} catch (err) {
			this.logger.error('[BasketStore] deleteBasket error', err);
		}
		return false;
	}

	/**
	 * Перезагружает список корзин с сервера и обновляет активную корзину (по текущему id).
	 */
	async refreshBaskets(): Promise<void> {
		const accountKey = this.accountStore.accountKey();
		if (!accountKey) return;

		this._loading.set(true);
		this._error.set(null);

		try {
			const preferredBasketId = this._activeBasket()?.id ?? null;
			const baskets = await this.fetchBaskets();
			this.applyLoadedBaskets(accountKey, baskets, preferredBasketId);
		} catch (err) {
			this.logger.error('[BasketStore] Error refreshing baskets', err);
			this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки корзин');
		} finally {
			this._loading.set(false);
		}
	}

	// ── Private ────────────────────────────────────────────

	/**
	 * Сумма корзины по списку офферов: позиции по базовой цене + авиа по направлениям (одна доплата на department).
	 * Используется в оптимистичных обновлениях и при применении подписок (без refetch).
	 */
	private computeBasketSum(offers: OfferCalculated[]): number {
		const itemsSum = offers.reduce((acc, o) => {
			const qty = o.basketItem?.quantity ?? 0;
			const price = o.basketItem?.price ?? o.prices?.price ?? 0;
			return acc + price * qty;
		}, 0);
		const aviaByKey = new Map<number, number>();
		for (const o of offers) {
			if (o.basketItem?.avia !== true) continue;
			const aviaPrice = o.delivery?.aviaPrice;
			if (aviaPrice == null || Number(aviaPrice) <= 0) continue;
			const key = o.pricelist?.departmentId ?? o.pricelist?.id;
			if (key != null && !aviaByKey.has(key)) {
				aviaByKey.set(key, Number(aviaPrice));
			}
		}
		const aviaTotal = [...aviaByKey.values()].reduce((a, b) => a + b, 0);
		return itemsSum + aviaTotal;
	}

	/**
	 * Загружает список корзин через GraphQL и выбирает активную.
	 *
	 * Правила выбора активной корзины:
	 * 1. Пытаемся восстановить из localStorage по accountKey
	 * 2. Если не найдена — выбираем первую
	 * 3. Обновляем localStorage
	 */
	private async loadBasketsForAccount(accountKey: AccountKey): Promise<void> {
		this._activeBasket.set(null);
		this._baskets.set([]);
		this._loading.set(true);
		this._error.set(null);

		try {
			this.logger.info('[BasketStore] Loading baskets for accountKey:', accountKey);
			const baskets = await this.fetchBaskets();
			this.applyLoadedBaskets(accountKey, baskets);
		} catch (err) {
			this.logger.error('[BasketStore] Error loading baskets', err);
			this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки корзин');
		} finally {
			this._loading.set(false);
		}
	}

	/**
	 * Полная очистка состояния.
	 */
	private clear(): void {
		this._baskets.set([]);
		this._activeBasket.set(null);
		this._souvenirByBasketId.set({});
		this._loyaltyProductsByBasketId.set({});
		this._loading.set(false);
		this._error.set(null);
	}

	private applyLoadedBaskets(
		accountKey: AccountKey,
		baskets: BasketModel[],
		preferredBasketId?: number | string | null,
	): void {
		this._baskets.set(baskets);

		if (baskets.length === 0) {
			this._activeBasket.set(null);
			this.persistence.removeBasketIdForAccount(accountKey);
			this._error.set('Не удалось получить рабочую корзину для аккаунта.');
			return;
		}

		const preferredId = preferredBasketId == null ? null : String(preferredBasketId);
		const savedBasketId = this.persistence.getBasketIdForAccount(accountKey);
		const activeBasket =
			(preferredId ? baskets.find(b => String(b.id) === preferredId) : null) ??
			(savedBasketId ? baskets.find(b => String(b.id) === savedBasketId) : null) ??
			baskets[0]!;

		this._activeBasket.set(activeBasket);
		this.persistence.setBasketIdForAccount(accountKey, String(activeBasket.id));
	}

	/**
	 * Загрузка корзин через Apollo GET_BASKETS query.
	 * Повторяет вызов из BootstrapService.
	 */
	private async fetchBaskets(): Promise<BasketModel[]> {
		const result$ = this.apollo
			.watchQuery<{ baskets: BasketModel[] }>({
				query: GET_BASKETS,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data?.baskets ?? []));

		return firstValueFrom(result$);
	}
}
