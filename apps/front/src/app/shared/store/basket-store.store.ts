import { effect, inject, Injectable, signal, DestroyRef } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { SessionService } from '../../core/services/session.service';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AccountSignalStore } from '../signal-store/account.signal-store';
import { UserSignalStore } from '../signal-store/user.signal-store';

// проверить и удалить
@Injectable({ providedIn: 'root' })
export class BasketStore {
	readonly localStorageSyncService = inject(LocalStorageSyncService);
	sessionService = inject(SessionService);
	private destroyRef = inject(DestroyRef);
	private cartStore = inject(CartStore);
	private accountStore = inject(AccountSignalStore);
	private userStore = inject(UserSignalStore);

	readonly baskets = signal<BasketModel[]>([]);
	private basketsSub?: Subscription;
	private lastAccountId: number | null = null;
	private apollo = inject(Apollo);

	constructor() {
		// Подписка на изменения accountDetail из signal store
		// effect() отслеживает изменения accountDetail и загружает корзины
		effect(() => {
			// Явно читаем accountDetail и accountId для отслеживания изменений
			const accountDetail = this.accountStore.accountDetail();
			const accountId = this.accountStore.accountId();

			// Получаем userId из UserSignalStore (основной источник) или из sessionSignal (fallback для sid)
			const user = this.userStore.user();
			const userIdFromStore = user?.id ?? null;
			const session = this.sessionService.sessionSignal();
			const userIdFromSession = session?.user?.id ?? null;
			const userId = userIdFromStore ?? userIdFromSession;

			// Если пользователь отсутствует, чистим корзины и выходим
			if (!userId) {
				if (this.lastAccountId !== null) {
					this.baskets.set([]);
					this.lastAccountId = null;
				}
				return;
			}

			// Загружаем корзины только если accountDetail установлен (не null)
			// И если accountId изменился (чтобы не перезагружать при каждом изменении)
			if (accountDetail && accountId !== null && accountId !== this.lastAccountId) {
				this.lastAccountId = accountId;
				// Вызываем loadBaskets только если accountDetail установлен
				this.loadBaskets();
			} else if (!accountDetail && this.lastAccountId !== null) {
				// Если accountDetail стал null - очищаем корзины
				this.baskets.set([]);
				this.lastAccountId = null;
			}
		});
	}

	loadBaskets() {
		// Отписываем предыдущую подписку, чтобы не накапливались подписки при смене пользователя/сессии
		if (this.basketsSub) {
			this.basketsSub.unsubscribe();
			this.basketsSub = undefined;
		}

		this.basketsSub = this.apollo
			.watchQuery<{ baskets: BasketModel[] }>({
				query: GET_BASKETS,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe(({ data }) => {
				const baskets = data?.baskets || [];
				this.baskets.set(baskets);

				if (baskets.length === 0) {
					// Нет корзин - очищаем активную
					this.localStorageSyncService.setBasketActiveId(null);
					return;
				}

				// --- Логика выбора активной корзины ---
				// Если есть sid в hash - читаем из session_${sid}
				// Если нет sid - читаем напрямую из basketActiveId в localStorage
				let activeBasketId: number | null = null;
				let savedBasketId: number | null = null;

				// Проверяем наличие sid в URL
				const hasSid =
					typeof window !== 'undefined' && window.location.hash.includes('sid=');

				if (hasSid) {
					// Если есть sid - читаем из session_${sid}
					const sidMatch = window.location.hash.match(/sid=([^&]+)/);
					const sid = sidMatch?.[1];

					if (sid) {
						const sessionRaw = localStorage.getItem(`session_${sid}`);
						if (sessionRaw) {
							try {
								const session = JSON.parse(sessionRaw);
								savedBasketId = session?.basketActiveId ?? null;
							} catch {
								// Игнорируем ошибки парсинга
							}
						}
					}
				} else {
					// Если нет sid - читаем напрямую из basketActiveId в localStorage
					const basketActiveIdRaw = localStorage.getItem('basketActiveId');
					if (basketActiveIdRaw) {
						try {
							savedBasketId = Number(basketActiveIdRaw);
							if (isNaN(savedBasketId)) {
								savedBasketId = null;
							}
						} catch {
							// Игнорируем ошибки парсинга
						}
					}
				}

				// Проверяем, существует ли сохраненная корзина в текущем списке корзин
				if (
					savedBasketId !== null &&
					baskets.some(b => Number(b.id) === Number(savedBasketId))
				) {
					activeBasketId = Number(savedBasketId);
				}

				// Если активная корзина не найдена (нет сохраненной или она устарела) - выбираем первую
				if (!activeBasketId && baskets.length > 0) {
					activeBasketId = Number(baskets[0].id);
				}

				// Устанавливаем активную корзину
				// ВАЖНО: setBasketActiveId сохраняет в localStorage через session_${sid}
				// Это нужно для синхронизации сигнала и localStorage
				if (activeBasketId) {
					this.localStorageSyncService.setBasketActiveId(activeBasketId);
					// И сразу подгружаем офферы (запрос basket) для активной корзины
					// Это второй запрос после baskets - получаем состав активной корзины
					this.cartStore.loadOffersByBasketId(activeBasketId);
				}
			});
	}
}
