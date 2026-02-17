import { Injectable, effect, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { Subscription } from 'rxjs';
import { AccountStore, BasketStore } from '../stores';
import { AuthStore } from '../../stores';
import { WebSocketControllerService } from '../../../core/services/websocket-controller.service';
import {
  BasketItemAddedOutput,
  BasketItemRemovedOutput,
  BasketItemUpdatedOutput,
} from '@common/back-gql/graphql';
import { BASKET_ITEM_ADDED, BASKET_ITEM_REMOVED, BASKET_ITEM_UPDATED } from '../graphql';

/**
 * AccountSubscriptionService — единая точка подписок на real-time события по account.
 *
 * Подписывается на basketItemAdded, basketItemRemoved, basketItemUpdated.
 * При получении событий вызывает методы BasketStore для обновления состояния.
 * Реагирует на смену account и auth — отписывается при отсутствии.
 */ 
@Injectable()
export class AccountSubscriptionService {
  private readonly accountStore = inject(AccountStore);
  private readonly authStore = inject(AuthStore);
  private readonly basketStore = inject(BasketStore);
  private readonly apollo = inject(Apollo);
  private readonly wsController = inject(WebSocketControllerService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private subscriptions: Subscription[] = [];
  private reconnectedSub: Subscription | null = null;

  /**
   * Явный вызов после accountStore.init().
   * Effect может отработать с null до init — вызов из ngOnInit гарантирует подключение.
   */
  connectIfReady(): void {
    if (!this.isBrowser) return;

    const accountKey = this.accountStore.accountKey();
    const accountId = this.accountStore.accountId();
    const isAuth = this.authStore.isAuthenticated();

    if (!isAuth || !accountKey || accountId == null) {
      console.log('[AccountSubscriptionService] connectIfReady: skip (no auth or account)', {
        isAuth,
        accountKey,
        accountId,
      });
      return;
    }

    console.log('[AccountSubscriptionService] connectIfReady: connecting', { accountId, accountKey });
    this.connect();
  }

  constructor() {
    if (this.isBrowser) {
      effect((onCleanup) => {
        const accountKey = this.accountStore.accountKey();
        const accountId = this.accountStore.accountId();
        const isAuth = this.authStore.isAuthenticated();

        if (!isAuth || !accountKey || accountId == null) {
          console.log('[AccountSubscriptionService] Skip connect: no auth or account', {
            isAuth,
            accountKey,
            accountId,
          });
          this.disconnectAll();
          this.wsController.disconnect();
          onCleanup(() => {
            this.disconnectAll();
            this.wsController.disconnect();
          });
          return;
        }

        console.log('[AccountSubscriptionService] Connecting subscriptions', {
          accountId,
          accountKey,
        });
        this.connect();
        onCleanup(() => {
          console.log('[AccountSubscriptionService] Cleanup: disconnecting subscriptions and WS');
          this.disconnectAll();
          this.wsController.disconnect();
        });
      });
    }
  }

  private connect(): void {
    this.disconnectAll();

    this.reconnectedSub?.unsubscribe();
    this.reconnectedSub = this.wsController.onReconnected.subscribe(() => {
      console.log('[AccountSubscriptionService] WS reconnected — refreshing baskets');
      void this.basketStore.refreshBaskets();
    });

    const accountId = this.accountStore.accountId();
    console.log('[AccountSubscriptionService] Subscribing to basketItemAdded, basketItemRemoved, basketItemUpdated', {
      accountId,
    });

    // Подписываемся без basketId — получаем все события по account (включая другие корзины)
    const subAdded = this.apollo
      .subscribe({
        query: BASKET_ITEM_ADDED,
      })
      .subscribe({
        next: (result) => {
          const payload = (result.data as { basketItemAdded?: BasketItemAddedOutput } | undefined)?.basketItemAdded;
          if (payload) {
            console.log('[AccountSubscriptionService] basketItemAdded received', {
              offerId: payload.offer.id,
              basketId: payload.basketId,
              itemId: payload.offer.basketItem?.id,
            });
            this.basketStore.applyBasketItemAdded(payload);
          }
        },
        error: (err) =>
          console.error('[AccountSubscriptionService] basketItemAdded error:', err),
      });

    const subRemoved = this.apollo
      .subscribe({
        query: BASKET_ITEM_REMOVED,
      })
      .subscribe({
        next: (result) => {
          const payload = (result.data as { basketItemRemoved?: BasketItemRemovedOutput } | undefined)?.basketItemRemoved;
          if (payload) {
            console.log('[AccountSubscriptionService] basketItemRemoved received', payload);
            this.basketStore.applyBasketItemRemoved(payload);
          }
        },
        error: (err) =>
          console.error('[AccountSubscriptionService] basketItemRemoved error:', err),
      });

    const subUpdated = this.apollo
      .subscribe({
        query: BASKET_ITEM_UPDATED,
      })
      .subscribe({
        next: (result) => {
          const payload = (result.data as { basketItemUpdated?: BasketItemUpdatedOutput } | undefined)?.basketItemUpdated;
          if (payload) {
            console.log('[AccountSubscriptionService] basketItemUpdated received', {
              itemId: payload.offer.basketItem?.id,
              basketId: payload.basketId,
              offerId: payload.offer.id,
            });
            this.basketStore.applyBasketItemUpdated(payload);
          }
        },
        error: (err) =>
          console.error('[AccountSubscriptionService] basketItemUpdated error:', err),
      });

    this.subscriptions = [subAdded, subRemoved, subUpdated];
  }

  private disconnectAll(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
    this.reconnectedSub?.unsubscribe();
    this.reconnectedSub = null;
  }
}
