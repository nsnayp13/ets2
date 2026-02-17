import { Injectable } from '@angular/core';
import { createClient, Client, ClientOptions } from 'graphql-ws';
import { Observable, Subject } from 'rxjs';

/**
 * Управляет жизненным циклом graphql-ws клиента.
 * Позволяет принудительно отключиться (disconnect) при смене account,
 * чтобы следующая подписка создала новое соединение с новыми connectionParams.
 * При реконнекте после обрыва соединения эмитит onReconnected$.
 */
@Injectable({ providedIn: 'root' })
export class WebSocketControllerService {
  private client: Client | null = null;
  private options: ClientOptions | null = null;
  private readonly reconnect$ = new Subject<void>();
  private wasClosed = false;

  /**
   * Инициализация опций клиента. Вызывается из createApollo.
   * Оборачивает on.opened / on.closed для детекции реконнекта.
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
          on.opened?.(socket);
        },
        closed: (event: unknown) => {
          this.wasClosed = true;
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
   * Возвращает текущий клиент, создавая новый если нужно.
   */
  getClient(): Client {
    if (!this.client) {
      if (!this.options) {
        throw new Error('[WebSocketControllerService] Options not set. Call setOptions first.');
      }
      // eslint-disable-next-line no-console
      console.log('[WebSocketControllerService] Creating new WS client');
      this.client = createClient(this.options);
    }
    return this.client;
  }

  /**
   * Отключает текущее соединение. Следующий getClient() создаст новый клиент.
   */
  disconnect(): void {
    if (this.client) {
      // eslint-disable-next-line no-console
      console.log('[WebSocketControllerService] Disconnecting WS client');
      try {
        this.client.dispose();
      } catch {
        // ignore
      }
      this.client = null;
    }
  }
}
