import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';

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

	// Signals
	currentOfferRequest = signal<OfferRequestOutput | null>(null);
	items = signal<OfferRequestItemOutput[]>([]);
	messages = signal<OfferRequestMessageOutput[]>([]);
	loading = signal<boolean>(false);
	error = signal<string | null>(null);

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
	 * Добавить товар в проценку
	 */
	async addItem(
		offerRequestId: number,
		productId: number,
		hitId: number,
		quantity: number,
		order?: number,
	): Promise<void> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ addOfferRequestItem: OfferRequestItemOutput }>({
					mutation: ADD_OFFER_REQUEST_ITEM,
					variables: {
						input: { offerRequestId, productId, hitId, quantity, order },
					},
				}),
			);

			if (!result.data?.addOfferRequestItem) {
				throw new Error('Failed to add item: no data returned');
			}

			const newItem = result.data.addOfferRequestItem;
			this.items.update(items => [...items, newItem]);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to add item');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Обновить товар в проценке
	 */
	async updateItem(itemId: number, input: { quantity?: number; order?: number }): Promise<void> {
		this.loading.set(true);
		this.error.set(null);

		try {
			const result = await firstValueFrom(
				this.apollo.mutate<{ updateOfferRequestItem: OfferRequestItemOutput }>({
					mutation: UPDATE_OFFER_REQUEST_ITEM,
					variables: { id: itemId, input },
				}),
			);

			if (!result.data?.updateOfferRequestItem) {
				throw new Error('Failed to update item: no data returned');
			}

			const updatedItem = result.data.updateOfferRequestItem;
			this.items.update(items =>
				items.map(item => (item.id === itemId ? updatedItem : item)),
			);
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to update item');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Удалить товар из проценки
	 */
	async removeItem(itemId: number): Promise<void> {
		this.loading.set(true);
		this.error.set(null);

		try {
			await firstValueFrom(
				this.apollo.mutate<{ removeOfferRequestItem: boolean }>({
					mutation: REMOVE_OFFER_REQUEST_ITEM,
					variables: { id: itemId },
				}),
			);

			this.items.update(items => items.filter(item => item.id !== itemId));
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to remove item');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Отправить сообщение (с AI обработкой)
	 * Использует REST API для поддержки загрузки файлов
	 */
	async sendMessage(offerRequestId: number, text?: string, file?: File): Promise<string> {
		this.loading.set(true);
		this.error.set(null);

		try {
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

			// Отправляем через REST API
			const result = await firstValueFrom(
				this.http.post<{ response: string }>(
					`${environment.apiUrl}/api/offer-request/send-message`,
					formData,
				),
			);

			const response = result.response;

			// Перезагружаем сообщения
			await this.loadOfferRequest(offerRequestId);

			return response;
		} catch (err: Any) {
			this.error.set(err.message || 'Failed to send message');
			throw err;
		} finally {
			this.loading.set(false);
		}
	}

	/**
	 * Очистить текущую проценку
	 */
	clear(): void {
		this.currentOfferRequest.set(null);
		this.items.set([]);
		this.messages.set([]);
		this.error.set(null);
	}
}
