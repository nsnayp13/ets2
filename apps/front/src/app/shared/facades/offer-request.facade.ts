import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, Subscription } from 'rxjs';
import { environment } from '@environments/environment';
import { LoggerService } from '../../core/services/logger.service';
import { FetchResult } from '@apollo/client/core';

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
import { OFFER_REQUEST_ITEM_CHANGED } from '../../pages/admin/procenki/graphql/offer-request.subscriptions';

export interface OfferRequestOutput {
	id: number;
	title?: string;
	dateCreate: Date;
	dateModified: Date;
	accountId: number;
	basketId: number;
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

	// Signals
	currentOfferRequest = signal<OfferRequestOutput | null>(null);
	items = signal<OfferRequestItemOutput[]>([]);
	messages = signal<OfferRequestMessageOutput[]>([]);
	loading = signal<boolean>(false);
	error = signal<string | null>(null);

	// Подписка на изменения товаров
	private currentItemsSubscriptionOfferRequestId: number | null = null;
	private currentItemsSubscription: Subscription | null = null;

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

		this.currentItemsSubscription = this.apollo
			.subscribe({
				query: OFFER_REQUEST_ITEM_CHANGED,
				variables: { offerRequestId },
			})
			.subscribe({
				next: (result: FetchResult<unknown>) => {
					const typedResult = result as FetchResult<{
						offerRequestItemChanged: OfferRequestItemOutput & { action: string };
					}>;
					const changedItem = typedResult.data?.offerRequestItemChanged;
					if (!changedItem) {
						return;
					}
					const action = changedItem.action;

					// Обновляем локальное состояние в зависимости от действия
					if (action === 'added') {
						// Добавляем товар
						this.items.update(items => {
							// Проверяем, нет ли уже такого товара
							const exists = items.some(item => item.id === changedItem.id);
							if (exists) {
								return items;
							}
							return [...items, changedItem];
						});
					} else if (action === 'updated') {
						// Обновляем товар
						this.items.update(items =>
							items.map(item => (item.id === changedItem.id ? changedItem : item)),
						);
					} else if (action === 'removed') {
						// Удаляем товар
						this.items.update(items =>
							items.filter(item => item.id !== changedItem.id),
						);
					}
				},
				error: (error: unknown) => {
					this.logger.error('[OfferRequestFacade] Items subscription error:', error);
				},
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
		this.currentItemsSubscriptionOfferRequestId = null;

		this.currentOfferRequest.set(null);
		this.items.set([]);
		this.messages.set([]);
		this.error.set(null);
	}
}
