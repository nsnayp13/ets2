import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { LocalStorageSyncService } from '../services/local-storage-sync.service';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';
import { LoggerService } from '../services/logger.service';
import { SessionService } from '../services/session.service';
import { AuthSessionService } from '../services/auth-session.service';
import { LocalStorageService } from '../services/local-storage.service';
import { take } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class PrimarySessionFacade {
	constructor(
		private apollo: Apollo,
		private localStorageSyncService: LocalStorageSyncService,
		private cartStore: CartStore,
		private logger: LoggerService,
		private sessionService: SessionService,
		private authSessionService: AuthSessionService,
		private localStorage: LocalStorageService,
	) {}

	/**
	 * Инициализирует контекст основного пользователя после логина:
	 * - загружает созданную session_* в sessionSignal
	 * - выбирает активную корзину
	 * - подгружает офферы для вычисления и фиксации суммы в сессии
	 */
	initPrimaryUserBasketAndSum(userId: string): void {
		// Подгружаем только что созданную session_* в sessionSignal
		this.sessionService.loadSessionForUserId(String(userId));

		// Дожидаемся, пока sessionSignal обновится пользователем, затем один раз тянем корзины
		const ensureSessionAndLoad = (attempt = 0) => {
			const currentUserId = this.sessionService.getSession()?.user?.id;
			if (String(currentUserId) !== String(userId)) {
				if (attempt < 40) {
					setTimeout(() => ensureSessionAndLoad(attempt + 1), 50);
				}
				return;
			}

			this.apollo
				.watchQuery<{ baskets: BasketModel[] }>({
					query: GET_BASKETS,
					fetchPolicy: 'network-only',
				})
				.valueChanges.pipe(take(1))
				.subscribe({
					next: ({ data }) => {
						const baskets = data?.baskets || [];
						if (baskets.length > 0) {
							const firstId = Number(baskets[0].id);
							if (Number.isFinite(firstId)) {
								this.localStorageSyncService.setBasketActiveId(firstId);
								this.cartStore.loadOffersByBasketId(firstId);
							}
						}
					},
					error: err => {
						this.logger.error('Ошибка при получении корзин', err);
					},
				});
		};

		ensureSessionAndLoad();
	}

	/**
	 * Полный сценарий для основного пользователя:
	 * - создаёт primary session (без изменения URL)
	 * - загружает session_* в sessionSignal
	 * - инициализирует активную корзину и сумму
	 */
	setupPrimaryUserSessionAndBasket(user: { id: string; email: string; name?: string }): void {
		this.authSessionService.ensurePrimaryUserSession(user, false);
		this.initPrimaryUserBasketAndSum(user.id);
	}

	/**
	 * Восстанавливает primary-session при отсутствии sid в URL:
	 * - ищет session_* по id текущего пользователя (из localStorage 'user')
	 * - если нашёл и в URL нет sid — проставляет sid в hash и инициализирует корзину/сумму
	 */
	restorePrimarySessionIfExists(): void {
		// Если sid уже есть в hash — ничего не делаем
		if (typeof window !== 'undefined' && window.location.hash.includes('sid=')) return;

		// Достаём основного пользователя из localStorage
		const user = this.localStorage.getItem<{ id: string; email: string }>('user');
		if (!user?.id) return;

		const sid = this.sessionService.findSidByUserId(String(user.id));
		if (!sid) return;

		// Проставляем sid в URL для унификации с гостевыми сессиями
		window.location.hash = `sid=${sid}`;

		// Загружаем сессию в сигнал и инициализируем корзину
		this.initPrimaryUserBasketAndSum(String(user.id));
	}

	/**
	 * Восстанавливает primary-session без изменения URL (без добавления sid в hash):
	 * - ищет session_* по id текущего пользователя (из localStorage 'user')
	 * - грузит session в sessionSignal и инициализирует корзину/сумму
	 */
	restorePrimarySessionSilently(): void {
		const user = this.localStorage.getItem<{ id: string; email: string }>('user');
		if (!user?.id) return;
		const sid = this.sessionService.findSidByUserId(String(user.id));
		if (!sid) return;
		// Если уже активна другая сессия (hash указывает на иной sid), не переключаемся молча
		const activeSidMatch =
			typeof window !== 'undefined' ? window.location.hash.match(/sid=([^&]+)/) : null;
		const activeSid = activeSidMatch?.[1] ?? null;
		if (activeSid && activeSid !== sid) return;

		// Без изменения URL — загружаем сессию и инициализируем корзину
		this.sessionService.loadSessionForUserId(String(user.id));
		this.initPrimaryUserBasketAndSum(String(user.id));
	}

	/**
	 * Возвращает активный basketActiveId для основного пользователя из session_ или null.
	 * Пытается сначала прочитать текущий sessionSignal, затем делает фоллбек через localStorage.
	 */
	getPrimaryActiveBasketId(): number | null {
		try {
			const fromSignal = this.sessionService.getSession()?.basketActiveId;
			if (typeof fromSignal === 'number') return fromSignal;

			const user = this.localStorage.getItem<{ id?: string | number }>('user');
			if (!user?.id) return null;

			const sid = this.sessionService.findSidByUserId(String(user.id));
			if (!sid) return null;
			const raw = localStorage.getItem(`session_${sid}`);
			if (!raw) return null;
			const session = JSON.parse(raw) as { basketActiveId?: number } | null;
			return typeof session?.basketActiveId === 'number' ? session.basketActiveId : null;
		} catch {
			return null;
		}
	}
}
