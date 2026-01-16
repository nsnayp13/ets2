import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, Subscription, Subject } from 'rxjs';
import { concatMap } from 'rxjs/operators';
import { environment } from '@environments/environment';
import { LoggerService } from '../../core/services/logger.service';
import { FetchResult } from '@apollo/client/core';
import { BasketFacade } from './basket.facade';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
import {
	GET_OFFER_REQUEST,
	GET_OFFER_REQUESTS,
} from '../../pages/admin/procenki/graphql/offer-request.queries';
import {
	CREATE_OFFER_REQUEST,
	UPDATE_OFFER_REQUEST,
	DELETE_OFFER_REQUEST,
	ADD_OFFER_REQUEST_ITEM,
	UPDATE_OFFER_REQUEST_ITEM,
	REMOVE_OFFER_REQUEST_ITEM,
} from '../../pages/admin/procenki/graphql/offer-request.mutations';
import { OFFER_REQUEST_EVENT } from '../../pages/admin/procenki/graphql/offer-request.subscriptions';

export interface OfferRequestOutput {
	id: number;
	title?: string;
	dateCreate: Date;
	dateModified: Date;
	accountId: number;
	basketId: number;
	orderId?: number | null;
	status: string;
	basket?: {
		id: number;
		sum?: number;
		title?: string;
	};
	items?: OfferRequestItemOutput[];
	messages?: OfferRequestMessageOutput[];
}

export interface OfferRequestItemOutput {
	id: number;
	offerRequestId: number;
	productId: number;
	hitId: number;
	quantity: number;
	order: number;
	dateCreate: Date;
	product?: {
		id: number;
		oem: string;
		name?: string;
		brand: {
			id: number;
			name: string;
			code: string;
		};
	};
}

export interface OfferRequestMessageOutput {
	id: number;
	offerRequestId: number;
	role: string;
	content: string;
	attachmentType: 'none' | 'audio' | 'image';
	attachmentUrl?: string;
	dateCreate: Date;
}

/**
 * Facade для управления состоянием OfferRequest
 */
@Injectable({
	providedIn: 'root',
})
export class OfferRequestFacade {
	private apollo = inject(Apollo);
	private http = inject(HttpClient);
	private logger = inject(LoggerService);
	private basketFacade = inject(BasketFacade);

	// Signals
	currentOfferRequest = signal<OfferRequestOutput | null>(null);
	items = signal<OfferRequestItemOutput[]>([]);
	messages = signal<OfferRequestMessageOutput[]>([]);
	loading = signal<boolean>(false);
	error = signal<string | null>(null);

	// Подписка на изменения товаров
	private currentItemsSubscriptionOfferRequestId: number | null = null;
	private currentItemsSubscription: Subscription | null = null;
	// Очередь для последовательной обработки сообщений (исключает гонки)
	private itemsChangeQueue = new Subject<{
		changedItem: OfferRequestItemOutput & { action: string };
	}>();
	private itemsChangeQueueSubscription: Subscription | null = null;

	/**
	 * Загрузить проценку по ID
	 */
	async loadOfferRequest(id: number): Promise<void> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.query<{ offerRequest: OfferRequestOutput }>({
					query: GET_OFFER_REQUEST,
					variables: { id },
					fetchPolicy: 'network-only',
				}),
			);

			const offerRequest = result.data.offerRequest;
			this.logger.info(
				`[OfferRequestFacade] Loaded offer request ${offerRequest.id}, items: ${offerRequest.items?.length || 0}, messages: ${offerRequest.messages?.length || 0}`,
			);
			if (offerRequest.messages && offerRequest.messages.length > 0) {
				this.logger.info(
					`[OfferRequestFacade] Messages: ${JSON.stringify(offerRequest.messages.map(m => ({ id: m.id, role: m.role, content: m.content.substring(0, 50) })))}`,
				);
			}
			this.currentOfferRequest.set(offerRequest);
			this.items.set(offerRequest.items || []);
			this.messages.set(offerRequest.messages || []);

			// Подписываемся на изменения товаров
			this.subscribeToItemsChanges(id);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to load offer request');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Загрузить список проценок
	 */
	async loadOfferRequests(filter?: Any): Promise<OfferRequestOutput[]> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.query<{ offerRequests: OfferRequestOutput[] }>({
					query: GET_OFFER_REQUESTS,
					variables: { filter },
					fetchPolicy: 'network-only',
				}),
			);

			return result.data.offerRequests;
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to load offer requests');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Создать новую проценку
	 */
	async createOfferRequest(title?: string): Promise<OfferRequestOutput> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ createOfferRequest: OfferRequestOutput }>({
					mutation: CREATE_OFFER_REQUEST,
					variables: {
						input: { title },
					},
				}),
			);

			if (!result.data?.createOfferRequest) {
				throw new Error('Failed to create offer request: no data returned');
			}

			const offerRequest = result.data.createOfferRequest;
			this.currentOfferRequest.set(offerRequest);
			this.items.set([]);
			this.messages.set([]);

			// Подписываемся на изменения товаров
			this.subscribeToItemsChanges(offerRequest.id);

			return offerRequest;
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to create offer request');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Обновить проценку
	 */
	async updateOfferRequest(
		id: number,
		input: { title?: string; status?: string },
	): Promise<void> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ updateOfferRequest: OfferRequestOutput }>({
					mutation: UPDATE_OFFER_REQUEST,
					variables: { id, input },
				}),
			);

			if (!result.data?.updateOfferRequest) {
				throw new Error('Failed to update offer request: no data returned');
			}

			const offerRequest = result.data.updateOfferRequest;
			this.currentOfferRequest.set(offerRequest);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to update offer request');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Удалить проценку
	 */
	async deleteOfferRequest(id: number): Promise<boolean> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ deleteOfferRequest: boolean }>({
					mutation: DELETE_OFFER_REQUEST,
					variables: { id },
				}),
			);

			if (result.data?.deleteOfferRequest === undefined) {
				throw new Error('Failed to delete offer request: no data returned');
			}

			const success = result.data.deleteOfferRequest;
			if (success) {
				this.currentOfferRequest.set(null);
				this.items.set([]);
				this.messages.set([]);
			}

			return success;
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to delete offer request');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Добавить товар в проценку (fire-and-forget, обновления через pubsub)
	 */
	async addItem(
		offerRequestId: number,
		productId: number,
		hitId: number,
		quantity: number,
		order?: number,
	): Promise<void> {
		this.error.set(null);

		try {
			// Отправляем мутацию, но не обновляем локальное состояние
			// Обновления придут через pubsub subscription
			await firstValueFrom(
				this.apollo.mutate<{ addOfferRequestItem: OfferRequestItemOutput }>({
					mutation: ADD_OFFER_REQUEST_ITEM,
					variables: {
						input: { offerRequestId, productId, hitId, quantity, order },
					},
				}),
			);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to add item');
			throw err;
		}
	}

	/**
	 * Обновить товар в проценке (fire-and-forget, обновления через pubsub)
	 */
	async updateItem(itemId: number, input: { quantity?: number; order?: number }): Promise<void> {
		this.error.set(null);

		try {
			// Отправляем мутацию, но не обновляем локальное состояние
			// Обновления придут через pubsub subscription
			await firstValueFrom(
				this.apollo.mutate<{ updateOfferRequestItem: OfferRequestItemOutput }>({
					mutation: UPDATE_OFFER_REQUEST_ITEM,
					variables: { id: itemId, input },
				}),
			);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to update item');
			throw err;
		}
	}

	/**
	 * Удалить товар из проценки (fire-and-forget, обновления через pubsub)
	 */
	async removeItem(itemId: number): Promise<void> {
		this.error.set(null);

		try {
			// Отправляем мутацию, но не обновляем локальное состояние
			// Обновления придут через pubsub subscription
			await firstValueFrom(
				this.apollo.mutate<{ removeOfferRequestItem: boolean }>({
					mutation: REMOVE_OFFER_REQUEST_ITEM,
					variables: { id: itemId },
				}),
			);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to remove item');
			throw err;
		}
	}

	/**
	 * Отправить сообщение (fire-and-forget, обновления через pubsub)
	 * Использует REST API для поддержки загрузки файлов
	 */
	async sendMessage(offerRequestId: number, text?: string, file?: File): Promise<void> {
		// Валидация offerRequestId
		if (!offerRequestId || offerRequestId === null || offerRequestId === undefined) {
			throw new Error('offerRequestId is required');
		}

		// Создаем FormData для отправки файлов
		const formData = new FormData();
		formData.append('offerRequestId', offerRequestId.toString());

		if (text) {
			formData.append('text', text);
		}

		if (file) {
			formData.append('file', file);
		}

		// Отправляем через REST API (fire-and-forget)
		// Не ждем ответа - все обновления придут через pubsub
		return new Promise<void>((resolve, reject) => {
			this.http
				.post<{
					response: string;
				}>(`${environment.apiUrl}/api/offer-request/send-message`, formData)
				.subscribe({
					next: () => {
						// Сообщение отправлено успешно, обновления придут через pubsub
						resolve();
					},
					error: (err: unknown) => {
						const errorMessage =
							err instanceof Error ? err.message : 'Failed to send message';
						this.error.set(errorMessage);
						reject(err);
					},
				});
		});
	}

	/**
	 * Подписка на изменения товаров через GraphQL subscription
	 */
	private subscribeToItemsChanges(offerRequestId: number): void {
		if (!offerRequestId) {
			return;
		}

		// Если уже подписаны на этот offerRequestId, ничего не делаем
		if (this.currentItemsSubscriptionOfferRequestId === offerRequestId) {
			return;
		}

		// Отписываемся от предыдущей подписки
		if (this.currentItemsSubscription) {
			this.currentItemsSubscription.unsubscribe();
			this.currentItemsSubscription = null;
		}

		// Запоминаем новый offerRequestId
		this.currentItemsSubscriptionOfferRequestId = offerRequestId;

		// Отписываемся от предыдущей очереди обработки
		if (this.itemsChangeQueueSubscription) {
			this.itemsChangeQueueSubscription.unsubscribe();
			this.itemsChangeQueueSubscription = null;
		}

		// Настраиваем очередь для последовательной обработки сообщений
		// concatMap гарантирует, что сообщения обрабатываются последовательно, без гонок
		this.itemsChangeQueueSubscription = this.itemsChangeQueue
			.pipe(concatMap(({ changedItem }) => this.processItemChange(changedItem)))
			.subscribe();

		// Подписываемся на GraphQL subscription и добавляем сообщения в очередь
		this.currentItemsSubscription = this.apollo
			.subscribe({
				query: OFFER_REQUEST_EVENT,
				variables: { offerRequestId },
			})
			.subscribe({
				next: (result: FetchResult<unknown>) => {
					const typedResult = result as FetchResult<{
						offerRequestEvent: {
							type: 'message' | 'item' | 'status';
							offerRequestId: number;
							message?: unknown;
							item?: OfferRequestItemOutput & { action: string };
							status?: unknown;
						};
					}>;
					const event = typedResult.data?.offerRequestEvent;

					// Логируем все события для отладки
					this.logger.info(
						`[OfferRequestFacade] Received subscription event: type=${event?.type}, hasItem=${!!event?.item}, hasMessage=${!!event?.message}, hasStatus=${!!event?.status}`,
					);

					if (!event || event.type !== 'item' || !event.item) {
						if (event?.type === 'status') {
							// Игнорируем статусные события - они обрабатываются в ChatComponent
							return;
						}
						this.logger.warn(
							`[OfferRequestFacade] Ignoring event: type=${event?.type}, hasItem=${!!event?.item}`,
						);
						return;
					}

					const changedItem = event.item;

					// Получаем текущее состояние для логирования
					const currentItemsBeforeQueue = this.items();
					this.logger.info(
						`[OfferRequestFacade] Received item subscription: action=${changedItem.action}, itemId=${changedItem.id} (type: ${typeof changedItem.id}), offerRequestId=${changedItem.offerRequestId}. Current items count: ${currentItemsBeforeQueue.length}, IDs: [${currentItemsBeforeQueue.map(i => i.id).join(', ')}]`,
					);

					// Добавляем сообщение в очередь для последовательной обработки
					this.itemsChangeQueue.next({ changedItem });
				},
				error: (error: unknown) => {
					this.logger.error('[OfferRequestFacade] Items subscription error:', error);
				},
			});
	}

	/**
	 * Обработка изменения товара (последовательная обработка без гонок)
	 * Используется через очередь для гарантии актуального состояния
	 */
	private processItemChange(
		changedItem: OfferRequestItemOutput & { action: string },
	): Promise<void> {
		return new Promise<void>(resolve => {
			const action = changedItem.action;

			this.logger.info(
				`[OfferRequestFacade] Processing item change: action=${action}, itemId=${changedItem.id} (type: ${typeof changedItem.id}), offerRequestId=${changedItem.offerRequestId}`,
			);

			// Получаем актуальное состояние на момент обработки
			const currentItems = this.items();

			this.logger.info(
				`[OfferRequestFacade] Current items before processing: [${currentItems.map(i => `${i.id} (type: ${typeof i.id})`).join(', ')}]`,
			);

			// Обновляем локальное состояние в зависимости от действия
			if (action === 'added') {
				// Добавляем товар
				// Сравниваем с учетом возможных различий типов (number vs string)
				const exists = currentItems.some(
					item => Number(item.id) === Number(changedItem.id),
				);
				if (exists) {
					this.logger.warn(
						`[OfferRequestFacade] Item ${changedItem.id} already exists, skipping add`,
					);
					resolve();
					return;
				}
				this.items.set([...currentItems, changedItem]);
				this.logger.info(
					`[OfferRequestFacade] Added item ${changedItem.id}. Total items: ${currentItems.length + 1}`,
				);
			} else if (action === 'updated') {
				// Обновляем товар
				// Сравниваем с учетом возможных различий типов (number vs string)
				const exists = currentItems.some(
					item => Number(item.id) === Number(changedItem.id),
				);
				if (!exists) {
					this.logger.warn(
						`[OfferRequestFacade] Item ${changedItem.id} not found for update, skipping. Current items: [${currentItems.map(i => i.id).join(', ')}]`,
					);
					resolve();
					return;
				}
				this.items.set(
					currentItems.map(item =>
						Number(item.id) === Number(changedItem.id) ? changedItem : item,
					),
				);
				this.logger.info(`[OfferRequestFacade] Updated item ${changedItem.id}`);
			} else if (action === 'removed') {
				// Удаляем товар
				// ВАЖНО: При удалении бэкенд отправляет только id, action и offerRequestId
				// Поэтому changedItem.id - это единственное, что нам нужно для удаления
				if (!changedItem.id && changedItem.id !== 0) {
					this.logger.error(
						`[OfferRequestFacade] Cannot remove item: id is missing in changedItem`,
						changedItem,
					);
					resolve();
					return;
				}

				// Сравниваем с учетом возможных различий типов (number vs string)
				const itemToRemoveId = Number(changedItem.id);

				// Детальное логирование для отладки проблемы с последним товаром
				this.logger.info(
					`[OfferRequestFacade] Attempting to remove item ${itemToRemoveId}. Current items count: ${currentItems.length}`,
				);

				if (currentItems.length === 1) {
					this.logger.info(
						`[OfferRequestFacade] Last item removal attempt. Current item ID: ${currentItems[0].id} (type: ${typeof currentItems[0].id}), Item to remove ID: ${itemToRemoveId} (type: ${typeof changedItem.id}), Match: ${Number(currentItems[0].id) === itemToRemoveId}`,
					);
				}

				const exists = currentItems.some(item => {
					const itemId = Number(item.id);
					const match = itemId === itemToRemoveId;
					if (!match && currentItems.length === 1) {
						this.logger.warn(
							`[OfferRequestFacade] ID mismatch: current item ID=${itemId}, remove ID=${itemToRemoveId}`,
						);
					}
					return match;
				});

				if (!exists) {
					this.logger.warn(
						`[OfferRequestFacade] Item ${itemToRemoveId} (type: ${typeof changedItem.id}) not found for removal, skipping. Current items: [${currentItems.map(i => `${i.id} (type: ${typeof i.id})`).join(', ')}]`,
					);
					resolve();
					return;
				}

				// Удаляем товар из списка
				const filtered = currentItems.filter(item => Number(item.id) !== itemToRemoveId);

				// ВАЖНО: Всегда устанавливаем новое состояние, даже если список пустой
				this.items.set(filtered);

				this.logger.info(
					`[OfferRequestFacade] Removed item ${itemToRemoveId}. Before: ${currentItems.length}, After: ${filtered.length}`,
				);

				// Дополнительная проверка: если список стал пустым, логируем это
				if (filtered.length === 0) {
					this.logger.info(`[OfferRequestFacade] All items removed. List is now empty.`);
				}

				// Проверяем, что состояние действительно обновилось
				const verifyItems = this.items();
				if (verifyItems.length !== filtered.length) {
					this.logger.error(
						`[OfferRequestFacade] State update failed! Expected length: ${filtered.length}, Actual length: ${verifyItems.length}`,
					);
				}

				// Обновляем корзину при удалении товара из проценки
				// Это необходимо, так как на беке товары удаляются из корзины по basketId и hitId
				this.basketFacade.basketUpdated.set(this.basketFacade.basketUpdated() + 1);
				this.logger.info(
					`[OfferRequestFacade] Triggered basket update after removing item ${itemToRemoveId}`,
				);
			} else {
				this.logger.warn(
					`[OfferRequestFacade] Unknown action: ${action} for item ${changedItem.id}`,
				);
			}

			resolve();
		});
	}

	/**
	 * Очистить текущую проценку
	 */
	clear(): void {
		// Отписываемся от подписки на товары
		if (this.currentItemsSubscription) {
			this.currentItemsSubscription.unsubscribe();
			this.currentItemsSubscription = null;
		}

		// Отписываемся от очереди обработки
		if (this.itemsChangeQueueSubscription) {
			this.itemsChangeQueueSubscription.unsubscribe();
			this.itemsChangeQueueSubscription = null;
		}

		this.currentItemsSubscriptionOfferRequestId = null;

		this.currentOfferRequest.set(null);
		this.items.set([]);
		this.messages.set([]);
		this.error.set(null);
	}
}
