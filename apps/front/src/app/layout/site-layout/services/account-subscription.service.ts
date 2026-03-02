import { Injectable, effect, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { Subscription } from 'rxjs';
import { AccountStore, BasketStore } from '../stores';
import { AuthStore } from '../../stores';
import { WebSocketControllerService } from '../../../core/services/websocket-controller.service';
import { LoggerService } from '../../../core/services/logger.service';
import {
	BasketItemAddedOutput,
	BasketItemRemovedOutput,
	BasketItemUpdatedOutput,
	BasketModel,
} from '../../../../../../common/back-gql/graphql';
import {
	BASKET_ITEM_ADDED,
	BASKET_ITEM_REMOVED,
	BASKET_ITEM_UPDATED,
	BASKET_ADDED,
	BASKET_REMOVED,
} from '../graphql';

/**
 * AccountSubscriptionService — единая точка подписок на real-time события по account.
 *
 * Подписывается на basketItemAdded, basketItemRemoved, basketItemUpdated,
 * basketAdded, basketRemoved.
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
	private readonly logger = inject(LoggerService);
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
			this.logger.info(
				'[AccountSubscriptionService] connectIfReady: skip (no auth or account)',
			);
			return;
		}

		this.logger.info('[AccountSubscriptionService] connectIfReady: connecting');
		this.connect();
	}

	constructor() {
		if (this.isBrowser) {
			effect(onCleanup => {
				const accountKey = this.accountStore.accountKey();
				const accountId = this.accountStore.accountId();
				const isAuth = this.authStore.isAuthenticated();

				if (!isAuth || !accountKey || accountId == null) {
					this.logger.info(
						'[AccountSubscriptionService] Skip connect: no auth or account',
					);
					this.disconnectAll();
					this.wsController.disconnect();
					onCleanup(() => {
						this.disconnectAll();
						this.wsController.disconnect();
					});
					return;
				}

				this.logger.info('[AccountSubscriptionService] Connecting subscriptions');
				this.connect();
				onCleanup(() => {
					this.logger.info(
						'[AccountSubscriptionService] Cleanup: disconnecting subscriptions and WS',
					);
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
			this.logger.info('[AccountSubscriptionService] WS reconnected — refreshing baskets');
			void this.basketStore.refreshBaskets();
		});

		this.logger.info(
			'[AccountSubscriptionService] Subscribing to basketItemAdded, basketItemRemoved, basketItemUpdated, basketAdded, basketRemoved',
		);

		// Подписываемся без basketId — получаем все события по account (включая другие корзины)
		const subAdded = this.apollo
			.subscribe({
				query: BASKET_ITEM_ADDED,
			})
			.subscribe({
				next: result => {
					const payload = (
						result.data as { basketItemAdded?: BasketItemAddedOutput } | undefined
					)?.basketItemAdded;
					if (payload) {
						this.basketStore.applyBasketItemAdded(payload);
					}
				},
				error: err =>
					this.logger.error('[AccountSubscriptionService] basketItemAdded error', err),
			});

		const subRemoved = this.apollo
			.subscribe({
				query: BASKET_ITEM_REMOVED,
			})
			.subscribe({
				next: result => {
					const payload = (
						result.data as { basketItemRemoved?: BasketItemRemovedOutput } | undefined
					)?.basketItemRemoved;
					if (payload) {
						this.basketStore.applyBasketItemRemoved(payload);
					}
				},
				error: err =>
					this.logger.error('[AccountSubscriptionService] basketItemRemoved error', err),
			});

		const subUpdated = this.apollo
			.subscribe({
				query: BASKET_ITEM_UPDATED,
			})
			.subscribe({
				next: result => {
					const payload = (
						result.data as { basketItemUpdated?: BasketItemUpdatedOutput } | undefined
					)?.basketItemUpdated;
					if (payload) {
						this.basketStore.applyBasketItemUpdated(payload);
					}
				},
				error: err =>
					this.logger.error('[AccountSubscriptionService] basketItemUpdated error', err),
			});

		const subBasketAdded = this.apollo.subscribe({ query: BASKET_ADDED }).subscribe({
			next: result => {
				const payload = (
					result.data as
						| { basketAdded?: { accountId: number; basket: BasketModel } }
						| undefined
				)?.basketAdded;
				if (payload) {
					this.basketStore.applyBasketAdded(payload);
				}
			},
			error: err => this.logger.error('[AccountSubscriptionService] basketAdded error', err),
		});

		const subBasketRemoved = this.apollo.subscribe({ query: BASKET_REMOVED }).subscribe({
			next: result => {
				const payload = (
					result.data as
						| { basketRemoved?: { accountId: number; basketId: number } }
						| undefined
				)?.basketRemoved;
				if (payload) {
					this.basketStore.applyBasketRemoved(payload);
				}
			},
			error: err =>
				this.logger.error('[AccountSubscriptionService] basketRemoved error', err),
		});

		this.subscriptions = [subAdded, subRemoved, subUpdated, subBasketAdded, subBasketRemoved];
	}

	private disconnectAll(): void {
		this.subscriptions.forEach(s => s.unsubscribe());
		this.subscriptions = [];
		this.reconnectedSub?.unsubscribe();
		this.reconnectedSub = null;
	}
}
