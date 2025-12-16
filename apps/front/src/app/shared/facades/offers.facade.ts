import { inject, Injectable, signal } from '@angular/core';
import { OfferCalculated } from '@common/back-gql/graphql';
import { BasketFacade } from './basket.facade';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';
import { SessionService } from '../../core/services/session.service';
import { LoggerService } from '../../core/services/logger.service';

export interface LocalBasketState {
	isInCart: boolean;
	quantity: number;
	itemId?: number | string;
	avia?: boolean;
}

export interface LocalBasketItem {
	id: string;
	name: string;
	price: number;
	quantity: number;
	sum: number;
	avia: boolean;
	isActual: boolean;
}

@Injectable({ providedIn: 'root' })
export class OffersFacade {
	private readonly basketFacade = inject(BasketFacade);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly sessionService = inject(SessionService);
	private readonly logger = inject(LoggerService);

	// Сигнал для локального состояния корзины (для мгновенного обновления UI)
	private readonly localBasketStates = signal<Map<number, LocalBasketState>>(new Map());

	// Сигнал для локального basketItem (для мгновенного обновления UI)
	private readonly localBasketItems = signal<Map<number, LocalBasketItem>>(new Map());

	/**
	 * Получить локальное состояние для конкретного оффера
	 */
	getLocalBasketState(offerId: number): LocalBasketState {
		const states = this.localBasketStates();
		const state = states.get(offerId) || {
			isInCart: false,
			quantity: 0,
			avia: false,
		};
		return state;
	}

	/**
	 * Получить сигнал локальных состояний (для отслеживания изменений)
	 */
	getLocalBasketStatesSignal() {
		return this.localBasketStates;
	}

	/**
	 * Получить сигнал локальных basketItems (для отслеживания изменений)
	 */
	getLocalBasketItemsSignal() {
		return this.localBasketItems;
	}

	/**
	 * Установить локальное состояние для конкретного оффера
	 */
	setLocalBasketState(offerId: number, state: LocalBasketState): void {
		const states = this.localBasketStates();
		const newStates = new Map(states);
		newStates.set(offerId, state);
		this.localBasketStates.set(newStates);
	}

	/**
	 * Получить локальный basketItem для конкретного оффера
	 */
	getLocalBasketItem(offerId: number): LocalBasketItem | null {
		const items = this.localBasketItems();
		return items.get(offerId) || null;
	}

	/**
	 * Установить локальный basketItem для конкретного оффера
	 */
	setLocalBasketItem(offerId: number, item: LocalBasketItem): void {
		const items = this.localBasketItems();
		const newItems = new Map(items);
		newItems.set(offerId, item);
		this.localBasketItems.set(newItems);
	}

	/**
	 * Проверить, добавлен ли товар в корзину
	 */
	isAddedToCart(offer: OfferCalculated): boolean {
		if (!offer?.id) return false;

		/**
		 * ВАЖНО: Оптимистичный UI управляется локально в компоненте через addedOverride.
		 * Здесь возвращаем только серверное состояние, чтобы не затрагивать другие инстансы
		 * одного и того же offer (исключаем глобальное влияние локальной Map-сигнализации).
		 */
		return !!offer.basketItem;
	}

	/**
	 * Проверить и синхронизировать состояние, если необходимо
	 */
	checkAndSyncOffer(offer: OfferCalculated): void {
		if (!offer?.id) return;

		const hasBasketItem = !!offer.basketItem;
		const localState = this.getLocalBasketState(offer.id);

		// Если есть basketItem, но локальное состояние не синхронизировано,
		// то синхронизируем его
		if (hasBasketItem && !localState.isInCart) {
			this.syncWithOffer(offer);
		}
	}

	/**
	 * Получить количество добавленных товаров
	 */
	getAddedQuantity(offer: OfferCalculated): number {
		if (!offer?.id) return 0;

		// Возвращаем количество из basketItem
		return offer.basketItem?.quantity || 0;
	}

	/**
	 * Получить basketItem
	 */
	getBasketItem(offer: OfferCalculated): LocalBasketItem | null {
		if (!offer?.id) return null;

		// Возвращаем локальный basketItem или создаем из offer.basketItem
		const localItem = this.getLocalBasketItem(offer.id);
		if (localItem) {
			return localItem;
		}

		// Если локального элемента нет, но есть offer.basketItem, создаем из него
		if (offer.basketItem) {
			return {
				id: offer.basketItem.id?.toString() || offer.id.toString(),
				name: offer.name || '',
				price: offer.basketItem.price || offer.prices.price,
				quantity: offer.basketItem.quantity || 0,
				sum:
					(offer.basketItem.price || offer.prices.price) *
					(offer.basketItem.quantity || 0),
				avia: offer.basketItem.avia || false,
				isActual: true, // По умолчанию считаем актуальным
			};
		}

		return null;
	}

	/**
	 * Добавить товар в корзину обновлением UI
	 *
	 * @param offer - Предложение для добавления
	 * @param quantity - Количество товара
	 * @param avia - Тип доставки (true - авиа, false - обычная)
	 * @param basketId - Опциональный ID корзины для переопределения активной корзины.
	 *                   Если не указан, используется активная корзина из session/localStorage.
	 *                   Используется для специальных случаев (например, компонент проценки).
	 * @param hitId - Опциональный hitId для использования при добавлении товара в корзину.
	 *                Если не указан, используется значение по умолчанию (0).
	 */
	addItemToBasket(
		offer: OfferCalculated,
		quantity: number,
		avia: boolean,
		basketId?: number,
		hitId?: number,
	): void {
		if (!offer?.id) return;

		// Если basketId передан явно - используем его, иначе берем из session/localStorage
		// Это позволяет переопределить активную корзину для конкретного компонента
		const activeBasketId =
			basketId ??
			this.sessionService.getSession()?.basketActiveId ??
			this.localStorageSyncService.basketActiveId();
		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		// Мгновенно обновляем локальное состояние для UI
		const newState: LocalBasketState = {
			isInCart: true,
			quantity: quantity,
			itemId: undefined, // Будет установлен после успешного добавления
			avia,
		};

		this.setLocalBasketState(offer.id, newState);

		// Создаем локальный basketItem для мгновенного UI
		const localBasketItem: LocalBasketItem = {
			id: offer.id.toString(), // Временно используем offer.id
			name: offer.name || '',
			price: offer.prices.price,
			quantity: quantity,
			sum: offer.prices.price * quantity,
			avia: avia,
			isActual: true, // По умолчанию считаем актуальным при добавлении
		};

		this.setLocalBasketItem(offer.id, localBasketItem);

		this.basketFacade
			.addItemToBasket({
				basketId: activeBasketId,
				offerId: Number(offer.id),
				hitId: hitId ?? 0,
				qty: quantity,
				price: offer.prices.price,
				avia,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Товар добавлен в корзину:', offer.id);
					} else {
						// Если добавление не удалось, восстанавливаем состояние
						this.restoreBasketState(offer);
					}
				},
				error: error => {
					this.logger.error('Ошибка добавления товара:', error);
					// Восстанавливаем состояние при ошибке
					this.restoreBasketState(offer);
				},
			});
	}

	/**
	 * Удалить товар из корзины с мгновенным обновлением UI
	 *
	 * @param offer - Предложение для удаления
	 * @param basketId - Опциональный ID корзины для переопределения активной корзины.
	 *                   Если не указан, используется активная корзина из session/localStorage.
	 *                   Используется для специальных случаев (например, компонент проценки).
	 */
	removeItemFromBasket(offer: OfferCalculated, basketId?: number): void {
		if (!offer?.id) return;

		// Если basketId передан явно - используем его, иначе берем из session/localStorage
		// Это позволяет переопределить активную корзину для конкретного компонента
		const activeBasketId =
			basketId ??
			this.sessionService.getSession()?.basketActiveId ??
			this.localStorageSyncService.basketActiveId();
		if (!activeBasketId) {
			this.logger.warn('Нет активной корзины');
			return;
		}

		// Мгновенно обновляем локальное состояние для UI
		const newState: LocalBasketState = {
			isInCart: false,
			quantity: 0,
			itemId: undefined,
			avia: false,
		};

		this.setLocalBasketState(offer.id, newState);

		// Очищаем локальный basketItem
		const items = this.localBasketItems();
		const newItems = new Map(items);
		newItems.delete(offer.id);
		this.localBasketItems.set(newItems);

		this.basketFacade
			.removeItemFromBasket({
				basketId: activeBasketId,
				offerId: Number(offer.id),
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Товар удален из корзины:', offer.id);
					} else {
						// Если удаление не удалось, восстанавливаем состояние
						this.restoreBasketState(offer);
					}
				},
				error: error => {
					this.logger.error('Ошибка удаления товара:', error);
					// Восстанавливаем состояние при ошибке
					this.restoreBasketState(offer);
				},
			});
	}

	/**
	 * Обновить количество товара в корзине с мгновенным обновлением UI
	 */
	updateItemQuantity(offer: OfferCalculated, newQuantity: number): void {
		if (!offer?.id || !offer.basketItem?.id) {
			this.logger.warn('Товар не найден в корзине');
			return;
		}

		// Проверяем, изменилось ли значение
		const currentQuantity = offer.basketItem.quantity || 1;
		if (newQuantity === currentQuantity) {
			return;
		}

		// Мгновенно обновляем локальное состояние для UI
		const currentState = this.getLocalBasketState(offer.id);
		const newState: LocalBasketState = {
			...currentState,
			quantity: newQuantity,
		};

		this.setLocalBasketState(offer.id, newState);

		this.basketFacade
			.updateItemQuantity({
				itemId: Number(offer.basketItem.id),
				price: offer.basketItem.price || 0,
				qty: newQuantity,
				avia: offer.basketItem.avia || false,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info(`Количество товара ${offer.id} обновлено: ${newQuantity}`);
					} else {
						// Если обновление не удалось, восстанавливаем состояние
						this.restoreBasketState(offer);
					}
				},
				error: error => {
					this.logger.error('Ошибка обновления количества товара:', error);
					// Восстанавливаем состояние при ошибке
					this.restoreBasketState(offer);
				},
			});
	}

	/**
	 * Обновить тип доставки товара в корзине с мгновенным обновлением UI
	 */
	updateDeliveryType(offer: OfferCalculated, avia: boolean): void {
		if (!offer?.id || !offer.basketItem?.id) {
			this.logger.warn('Товар не найден в корзине');
			return;
		}

		// Мгновенно обновляем локальное состояние для UI
		const currentState = this.getLocalBasketState(offer.id);
		const newState: LocalBasketState = {
			...currentState,
			avia,
		};

		this.setLocalBasketState(offer.id, newState);

		this.basketFacade
			.updateItem({
				itemId: Number(offer.basketItem.id),
				price: offer.basketItem.price || 0,
				qty: offer.basketItem.quantity,
				avia,
			})
			.subscribe({
				next: success => {
					if (success) {
						this.logger.info('Тип доставки обновлен в корзине:', avia);
					} else {
						// Если обновление не удалось, восстанавливаем состояние
						this.restoreBasketState(offer);
					}
				},
				error: error => {
					this.logger.error('Ошибка обновления типа доставки:', error);
					// Восстанавливаем состояние при ошибке
					this.restoreBasketState(offer);
				},
			});
	}

	/**
	 * Восстановить состояние корзины из данных offer
	 */
	private restoreBasketState(offer: OfferCalculated): void {
		if (!offer?.id) return;

		const basketItem = offer.basketItem;
		const isInCart = !!basketItem;
		const quantity = basketItem?.quantity || 0;
		const itemId = basketItem?.id;
		const avia = basketItem?.avia || false;

		const state: LocalBasketState = {
			isInCart,
			quantity,
			itemId,
			avia,
		};

		this.setLocalBasketState(offer.id, state);
	}

	/**
	 * Синхронизировать локальное состояние с данными offer
	 */
	syncWithOffer(offer: OfferCalculated): void {
		if (!offer?.id) return;

		const basketItem = offer.basketItem;
		const isInCart = !!basketItem;
		const quantity = basketItem?.quantity || 0;
		const itemId = basketItem?.id;
		const avia = basketItem?.avia || false;

		const currentState = this.getLocalBasketState(offer.id);
		const newState: LocalBasketState = {
			isInCart,
			quantity,
			itemId,
			avia,
		};

		// Обновляем только если состояние отличается
		if (
			currentState.isInCart !== isInCart ||
			currentState.quantity !== quantity ||
			currentState.itemId !== itemId ||
			currentState.avia !== avia
		) {
			this.setLocalBasketState(offer.id, newState);
		}

		// Синхронизируем локальный basketItem
		if (basketItem) {
			const localBasketItem: LocalBasketItem = {
				id: basketItem.id?.toString() || offer.id.toString(),
				name: offer.name || '',
				price: basketItem.price || offer.prices.price,
				quantity: basketItem.quantity || 0,
				sum: (basketItem.price || offer.prices.price) * (basketItem.quantity || 0),
				avia: basketItem.avia || false,
				isActual: true, // По умолчанию считаем актуальным
			};

			this.setLocalBasketItem(offer.id, localBasketItem);
		} else {
			// Очищаем локальный basketItem если товар не в корзине
			const items = this.localBasketItems();
			const newItems = new Map(items);
			newItems.delete(offer.id);
			this.localBasketItems.set(newItems);
		}
	}

	/**
	 * Очистить локальное состояние для конкретного оффера
	 */
	clearLocalState(offerId: number): void {
		// Очищаем локальное состояние
		const states = this.localBasketStates();
		const newStates = new Map(states);
		newStates.delete(offerId);
		this.localBasketStates.set(newStates);

		// Очищаем локальный basketItem
		const items = this.localBasketItems();
		const newItems = new Map(items);
		newItems.delete(offerId);
		this.localBasketItems.set(newItems);
	}

	/**
	 * Очистить все локальные состояния
	 */
	clearAllLocalStates(): void {
		this.localBasketStates.set(new Map());
	}
}
