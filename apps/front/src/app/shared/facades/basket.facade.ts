import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
	ADD_ITEM_TO_BASKET,
	CREATE_BASKET,
	REMOVE_ITEM_FROM_BASKET,
	UPDATE_ITEM_QUANTITY,
	UPDATE_ITEM,
} from '../graphql/basket/basket.mutations';
import { BasketModel } from '../../../../../common/back-gql/graphql';
import { BasketSignalStore } from '../signal-store/basket.signal-store';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { GET_BASKETS } from '../../components/cart/baskets.query';

export interface CreateBasketInput {
	title: string;
	visible: boolean;
}

export interface AddItemToBasketInput {
	basketId: number;
	offerId: number;
	hitId: number;
	qty: number;
	price: number;
	avia?: boolean;
}

export interface RemoveItemFromBasketInput {
	basketId: number;
	offerId: number;
}

export interface UpdateItemQuantityInput {
	itemId: number;
	price: number;
	qty: number;
	avia?: boolean;
}

export interface UpdateItemInput {
	itemId: number;
	price: number;
	qty: number;
	avia?: boolean;
}

@Injectable({ providedIn: 'root' })
export class BasketFacade {
	private readonly apollo = inject(Apollo);
	private readonly basketSignalStore = inject(BasketSignalStore);
	private readonly localStorageSyncService = inject(LocalStorageSyncService);
	private readonly notificationService = inject(NotificationToastService);

	// Сигнал для реактивного обновления корзины
	public basketUpdated = signal(0);

	// Геттеры для доступа к состоянию
	get basketActiveId() {
		return this.basketSignalStore.basketActiveId;
	}

	get sum() {
		return this.basketSignalStore.sum;
	}

	get totalCartQuantity() {
		return this.basketSignalStore.totalCartQuantity;
	}

	/**
	 * Создание новой корзины
	 */
	createBasket(input: CreateBasketInput): Observable<BasketModel> {
		return this.apollo
			.mutate<{ createBasket: BasketModel }>({
				mutation: CREATE_BASKET,
				variables: input,
				fetchPolicy: 'network-only',
				update: (cache, { data }) => {
					if (data?.createBasket) {
						// Обновляем кэш корзин
						const existingBaskets = cache.readQuery<{ baskets: BasketModel[] }>({
							query: GET_BASKETS,
						});

						if (existingBaskets) {
							cache.writeQuery({
								query: GET_BASKETS,
								data: {
									baskets: [...existingBaskets.baskets, data.createBasket],
								},
							});
						}

						// Устанавливаем новую корзину как активную
						this.basketSignalStore.setBasketActiveId(Number(data.createBasket.id));
					}
				},
			})
			.pipe(
				map(result => {
					if (!result.data?.createBasket) {
						throw new Error('Failed to create basket');
					}
					return result.data.createBasket;
				}),
			);
	}

	/**
	 * Добавление товара в корзину
	 */
	addItemToBasket(input: AddItemToBasketInput): Observable<boolean> {
		return this.apollo
			.mutate<{ basketAddItem: { id: string } }>({
				mutation: ADD_ITEM_TO_BASKET,
				variables: {
					...input,
					avia: input.avia || false, // По умолчанию обычная доставка
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const success = !!result.data?.basketAddItem?.id;
					if (success) {
						this.notificationService.addToast('Товар добавлен в корзину', 'ok');
						this.basketUpdated.set(this.basketUpdated() + 1); // Trigger update
					} else {
						this.notificationService.addToast('Ошибка добавления товара', 'error');
					}
					return success || false;
				}),
			);
	}

	/**
	 * Удаление товара из корзины
	 */
	removeItemFromBasket(input: RemoveItemFromBasketInput): Observable<boolean> {
		// Очищаем кэш Apollo Client для решения проблем с кэшированием схемы
		// this.apollo.client.clearStore();

		return this.apollo
			.mutate<{ basketRemoveItem: boolean }>({
				mutation: REMOVE_ITEM_FROM_BASKET,
				variables: input,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const success = result.data?.basketRemoveItem;
					if (success) {
						this.notificationService.addToast('Товар удален из корзины', 'ok');
						// Обновляем сигнал только при успешном удалении
						this.basketUpdated.set(this.basketUpdated() + 1);
					} else {
						this.notificationService.addToast('Ошибка удаления товара', 'error');
					}
					return success || false;
				}),
			);
	}

	/**
	 * Обновление количества товара в корзине
	 */
	updateItemQuantity(input: UpdateItemQuantityInput): Observable<boolean> {
		return this.apollo
			.mutate<{
				basketUpdateItem: {
					id: string;
					quantity: number;
					price: number;
					avia: boolean | null;
					name: string | null;
				};
			}>({
				mutation: UPDATE_ITEM_QUANTITY,
				variables: input,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const item = result.data?.basketUpdateItem;
					const success = !!item;
					if (success) {
						this.notificationService.addToast('Количество товара обновлено', 'ok');
						this.basketUpdated.set(this.basketUpdated() + 1); // Trigger update
					} else {
						this.notificationService.addToast(
							'Ошибка обновления количества товара',
							'error',
						);
					}
					return success || false;
				}),
			);
	}

	/**
	 * Обновление товара в корзине (количество, цена, тип доставки)
	 */
	updateItem(input: UpdateItemInput): Observable<boolean> {
		return this.apollo
			.mutate<{
				basketUpdateItem: {
					id: string;
					quantity: number;
					price: number;
					avia: boolean | null;
					name: string | null;
				};
			}>({
				mutation: UPDATE_ITEM,
				variables: input,
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const item = result.data?.basketUpdateItem;
					const success = !!item;

					if (success) {
						this.notificationService.addToast('Товар обновлен', 'ok');
						this.basketUpdated.set(this.basketUpdated() + 1); // Trigger update
						// Принудительно очищаем кэш Apollo для обновления данных
						// this.apollo.client.clearStore();
					} else {
						this.notificationService.addToast('Ошибка обновления товара', 'error');
					}
					return success || false;
				}),
			);
	}

	/**
	 * Установка активной корзины
	 */
	setActiveBasket(basketId: number): void {
		this.basketSignalStore.setBasketActiveId(basketId);
	}

	/**
	 * Получение активной корзины
	 */
	getActiveBasketId(): number | null {
		return this.basketSignalStore.basketActiveId();
	}
}
