import { Injectable, inject, PLATFORM_ID } from '@angular/core';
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
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';
import { AccountSignalStore } from '../../shared/signal-store/account.signal-store';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class PrimarySessionFacade {
	private userStore = inject(UserSignalStore);
	private accountStore = inject(AccountSignalStore);
	private apollo = inject(Apollo);
	private localStorageSyncService = inject(LocalStorageSyncService);
	private cartStore = inject(CartStore);
	private logger = inject(LoggerService);
	private sessionService = inject(SessionService);
	private authSessionService = inject(AuthSessionService);
	private localStorage = inject(LocalStorageService);
	private platformId = inject(PLATFORM_ID);

	/**
	 * Инициализирует контекст основного пользователя после логина:
	 * - загружает созданную session_* в sessionSignal
	 * - ждет установки accountDetail
	 * - выбирает активную корзину
	 * - подгружает офферы для вычисления и фиксации суммы в сессии
	 */
	initPrimaryUserBasketAndSum(userId: string): void {
		// Подгружаем только что созданную session_* в sessionSignal
		this.sessionService.loadSessionForUserId(String(userId));

		// Дожидаемся, пока sessionSignal обновится пользователем и accountDetail установится
		const ensureSessionAndAccountDetail = (attempt = 0) => {
			const currentUserId = this.sessionService.getSession()?.user?.id;
			const accountDetail = this.accountStore.accountDetail();

			// Проверяем что сессия загружена и accountDetail установлен
			if (String(currentUserId) !== String(userId) || !accountDetail) {
				if (attempt < 80) {
					// Увеличиваем количество попыток для ожидания accountDetail
					setTimeout(() => ensureSessionAndAccountDetail(attempt + 1), 50);
				}
				return;
			}

			// accountDetail установлен - можно загружать корзины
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

		ensureSessionAndAccountDetail();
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
	 * - ищет session_* по id текущего пользователя (из UserSignalStore или localStorage для sid)
	 * - если нашёл и в URL нет sid — проставляет sid в hash и инициализирует корзину/сумму
	 * - НЕ проставляет sid для /admin роутов
	 */
	restorePrimarySessionIfExists(): void {
		// Если sid уже есть в hash — ничего не делаем
		if (typeof window !== 'undefined' && window.location.hash.includes('sid=')) return;

		// НЕ проставляем sid для /admin роутов
		if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) return;

		// Получаем пользователя из store или localStorage (для случая с sid)
		const userFromStore = this.userStore.user();
		let userId: string | null = null;

		if (userFromStore?.id) {
			userId = String(userFromStore.id);
		} else if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
			// Fallback для случая с sid (вход под клиентом)
			const user = this.localStorage.getItem<{ id: string; email: string }>('user');
			userId = user?.id ? String(user.id) : null;
		}

		if (!userId) return;

		const sid = this.sessionService.findSidByUserId(userId);
		if (!sid) return;

		// Проставляем sid в URL для унификации с гостевыми сессиями
		window.location.hash = `sid=${sid}`;

		// Загружаем сессию в сигнал и инициализируем корзину
		this.initPrimaryUserBasketAndSum(userId);
	}

	/**
	 * Восстанавливает primary-session без изменения URL (без добавления sid в hash):
	 * - ищет session_* по id текущего пользователя (из UserSignalStore или localStorage для sid)
	 * - грузит session в sessionSignal и инициализирует корзину/сумму
	 */
	restorePrimarySessionSilently(): void {
		// Получаем пользователя из store или localStorage (для случая с sid)
		const userFromStore = this.userStore.user();
		let userId: string | null = null;

		if (userFromStore?.id) {
			userId = String(userFromStore.id);
		} else if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
			// Fallback для случая с sid (вход под клиентом)
			const user = this.localStorage.getItem<{ id: string; email: string }>('user');
			userId = user?.id ? String(user.id) : null;
		}

		if (!userId) return;

		const sid = this.sessionService.findSidByUserId(userId);
		if (!sid) return;
		// Если уже активна другая сессия (hash указывает на иной sid), не переключаемся молча
		const activeSidMatch =
			typeof window !== 'undefined' ? window.location.hash.match(/sid=([^&]+)/) : null;
		const activeSid = activeSidMatch?.[1] ?? null;
		if (activeSid && activeSid !== sid) return;

		// Без изменения URL — загружаем сессию и инициализируем корзину
		this.sessionService.loadSessionForUserId(userId);
		this.initPrimaryUserBasketAndSum(userId);
	}

	/**
	 * Возвращает активный basketActiveId для основного пользователя из session_ или null.
	 * Пытается сначала прочитать текущий sessionSignal, затем делает фоллбек через stores/localStorage.
	 */
	getPrimaryActiveBasketId(): number | null {
		try {
			const fromSignal = this.sessionService.getSession()?.basketActiveId;
			if (typeof fromSignal === 'number') return fromSignal;

			// Получаем userId из store или localStorage (для случая с sid)
			const userFromStore = this.userStore.user();
			let userId: string | null = null;

			if (userFromStore?.id) {
				userId = String(userFromStore.id);
			} else if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
				// Fallback для случая с sid (вход под клиентом)
				const user = this.localStorage.getItem<{ id?: string | number }>('user');
				userId = user?.id ? String(user.id) : null;
			}

			if (!userId) return null;

			const sid = this.sessionService.findSidByUserId(userId);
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
