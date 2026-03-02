import { Injectable, signal } from '@angular/core';
import { createClient, Client, ClientOptions } from 'graphql-ws';
import { Observable, Subject } from 'rxjs';

export type WsConnectionStatus = 'connected' | 'disconnected' | null;

/**
 * Управляет жизненным циклом graphql-ws клиента.
 * Позволяет принудительно отключиться (disconnect) при смене account,
 * чтобы следующая подписка создала новое соединение с новыми connectionParams.
 * При реконнекте после обрыва соединения эмитит onReconnected$.
 * connectionLost$ — только при реальном обрыве (не при нашем disconnect).
 */
@Injectable({ providedIn: 'root' })
export class WebSocketControllerService {
	private client: Client | null = null;
	private options: ClientOptions | null = null;
	private readonly reconnect$ = new Subject<void>();
	private readonly connectionLost$ = new Subject<void>();
	private wasClosed = false;
	private intentionalDisconnect = false;

	/** 'connected' | 'disconnected' | null (null = ещё не было соединения). */
	readonly connectionStatus = signal<WsConnectionStatus>(null);

	/**
	 * Инициализация опций клиента. Вызывается из createApollo.
	 * Оборачивает on.opened / on.closed для детекции реконнекта и обрыва.
	 */
	setOptions(options: ClientOptions): void {
		const on = options.on ?? {};
		this.options = {
			...options,
			on: {
				...on,
				opened: (socket: unknown) => {
					if (this.wasClosed) {
						this.reconnect$.next();
					}
					this.wasClosed = false;
					this.connectionStatus.set('connected');
					on.opened?.(socket);
				},
				closed: (event: unknown) => {
					if (this.intentionalDisconnect) {
						// Намеренное отключение (смена аккаунта, выход) — не показывать сообщения
						this.wasClosed = false;
						this.intentionalDisconnect = false;
						on.closed?.(event);
						return;
					}
					this.wasClosed = true;
					this.connectionStatus.set('disconnected');
					this.connectionLost$.next();
					on.closed?.(event);
				},
			},
		};
	}

	/**
	 * Срабатывает после восстановления соединения (первое открытие после закрытия).
	 */
	get onReconnected(): Observable<void> {
		return this.reconnect$.asObservable();
	}

	/**
	 * Срабатывает при реальном обрыве соединения (не при нашем disconnect).
	 */
	get onConnectionLost(): Observable<void> {
		return this.connectionLost$.asObservable();
	}

	/**
	 * Возвращает текущий клиент, создавая новый если нужно.
	 */
	getClient(): Client {
		if (!this.client) {
			if (!this.options) {
				throw new Error(
					'[WebSocketControllerService] Options not set. Call setOptions first.',
				);
			}
			// eslint-disable-next-line no-console
			console.log('[WebSocketControllerService] Creating new WS client');
			this.client = createClient(this.options);
		}
		return this.client;
	}

	/**
	 * Отключает текущее соединение. Следующий getClient() создаст новый клиент.
	 * Не эмитит connectionLost — это намеренное отключение.
	 */
	disconnect(): void {
		if (this.client) {
			this.intentionalDisconnect = true;
			// eslint-disable-next-line no-console
			console.log('[WebSocketControllerService] Disconnecting WS client');
			try {
				this.client.dispose();
			} catch {
				// ignore
			}
			this.client = null;
			this.connectionStatus.set(null);
		}
	}
}
