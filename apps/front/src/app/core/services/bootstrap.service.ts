import { Injectable, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { ProfileGraphqlService } from '../../shared/graphql/profile/profile.graphql';
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';
import { AccountSignalStore } from '../../shared/signal-store/account.signal-store';
import { BasketStore } from '../../shared/store/basket-store.store';
import { LocalStorageService } from './local-storage.service';
import { LocalStorageSyncService } from './local-storage-sync.service';
import { SessionService } from './session.service';
import { LoggerService } from './logger.service';
import { Theme } from '../../shared/enums/theme.enum';
import { BasketModel, ProfileModel } from '@common/back-gql/graphql';
import { GET_BASKETS } from '../../components/cart/baskets.query';

/**
 * Единый оркестратор инициализации приложения.
 *
 * Порядок:
 * 1. Profile — данные авторизации
 * 2. Определение accountId — из hash (session_${sid}) или из profile
 * 3. getAccountDetail — загрузка деталей аккаунта
 * 4. GetBaskets — загрузка корзин
 * 5. Установка активной корзины — из hash если есть, иначе первая
 * 6. ready = true — можно грузить offers и всё остальное
 *
 * При смене account (switchAccount) — шаги 3–6 заново.
 */
@Injectable({ providedIn: 'root' })
export class BootstrapService {
	private readonly platformId = inject(PLATFORM_ID);
	private readonly profileService = inject(ProfileGraphqlService);
	private readonly userStore = inject(UserSignalStore);
	private readonly accountStore = inject(AccountSignalStore);
	private readonly basketStore = inject(BasketStore);
	private readonly localStorageService = inject(LocalStorageService);
	private readonly localStorageSyncService = inject(LocalStorageSyncService, { optional: true });
	private readonly sessionService = inject(SessionService);
	private readonly logger = inject(LoggerService);
	private readonly apollo = inject(Apollo);

	/** true когда profile + account + baskets + activeBasket готовы. Offers page ждёт этот сигнал. */
	readonly ready = signal(false);

	/** Профиль текущего пользователя (для обратной совместимости). */
	private _profile: ProfileModel | null = null;
	get profile() {
		return this._profile;
	}

	/**
	 * Полная инициализация: profile → account → baskets → activeBasket → ready.
	 * Вызывается один раз из AppComponent.
	 * @returns ProfileModel | null — профиль для обратной совместимости с AuthenticationService.
	 */
	async bootstrap(): Promise<ProfileModel | null> {
		this.ready.set(false);

		// === Шаг 1: Profile ===
		const profile = await this.loadProfile();
		if (!profile) {
			return null; // Нет токена или профиль недоступен
		}
		this._profile = profile;

		// === Шаг 2: Определение accountId ===
		const hashInfo = this.readHashInfo();
		let accountId: number;

		if (hashInfo) {
			// Есть hash → вход под клиентом, ставим тему purple
			this.applyPurpleTheme();
			accountId = hashInfo.accountId;

			// Загружаем сессию в SessionService
			this.sessionService.loadSessionFromHash();
		} else {
			// Нет hash → собственный аккаунт из profile
			accountId = profile.accountId;
		}

		// === Шаги 3–6 ===
		await this.loadAccountAndBaskets(accountId, hashInfo?.basketId ?? null);

		return profile;
	}

	/**
	 * Смена аккаунта (менеджер выбрал клиента).
	 * Шаги 3–6: getAccountDetail → GetBaskets → activeBasket → ready.
	 */
	async switchAccount(accountId: number): Promise<void> {
		this.ready.set(false);

		// Сбрасываем предыдущие данные корзин
		this.basketStore.baskets.set([]);
		this.basketStore.basketActiveId.set(null);
		this.basketStore.offers.set([]);
		this.basketStore.sum.set(null);

		await this.loadAccountAndBaskets(accountId, null);
	}

	/**
	 * Обработчик hashchange — перечитываем данные из нового hash.
	 */
	async onHashChange(): Promise<void> {
		const hashInfo = this.readHashInfo();
		if (!hashInfo) return;

		this.sessionService.loadSessionFromHash();
		this.applyPurpleTheme();

		this.ready.set(false);
		await this.loadAccountAndBaskets(hashInfo.accountId, hashInfo.basketId);
	}

	// ==================== Приватные методы ====================

	/**
	 * Шаг 1: Загрузка профиля.
	 */
	private async loadProfile(): Promise<ProfileModel | null> {
		try {
			const result = (await firstValueFrom(this.profileService.getProfile())) as {
				data?: { profile?: ProfileModel };
			};
			const profile = result.data?.profile;
			if (!profile) return null;

			this.userStore.setUserFromProfile(profile);
			return profile;
		} catch (error) {
			this.logger.error('BootstrapService: ошибка загрузки профиля', error);
			return null;
		}
	}

	/**
	 * Шаги 3–6: accountDetail → baskets → activeBasket → ready.
	 */
	private async loadAccountAndBaskets(
		accountId: number,
		savedBasketId: number | null,
	): Promise<void> {
		// === Шаг 3: getAccountDetail ===
		try {
			const accountDetail = await firstValueFrom(
				this.profileService.getAccountDetailByUserId(accountId),
			);
			if (accountDetail) {
				this.accountStore.setAccountDetail(accountDetail);
			} else {
				this.logger.warn('BootstrapService: accountDetail не найден для id', accountId);
				return;
			}
		} catch (error) {
			this.logger.error('BootstrapService: ошибка загрузки accountDetail', error);
			return;
		}

		// === Шаг 4: GetBaskets ===
		let baskets: BasketModel[] = [];
		try {
			const result = await firstValueFrom(
				this.apollo.watchQuery<{ baskets: BasketModel[] }>({
					query: GET_BASKETS,
					fetchPolicy: 'network-only',
				}).valueChanges,
			);
			baskets = result.data?.baskets || [];
			this.basketStore.baskets.set(baskets);
		} catch (error) {
			this.logger.error('BootstrapService: ошибка загрузки корзин', error);
			this.basketStore.baskets.set([]);
		}

		// === Шаг 5: Выбор активной корзины ===
		if (baskets.length === 0) {
			this.basketStore.setBasketActiveId(null);
			this.ready.set(true);
			return;
		}

		// Пробуем восстановить из hash
		let activeBasketId: number | null = null;

		if (savedBasketId !== null) {
			// Проверяем, есть ли сохранённая корзина среди загруженных
			if (baskets.some(b => Number(b.id) === savedBasketId)) {
				activeBasketId = savedBasketId;
			}
		}

		// Если не из hash — пробуем из localStorage (для случая без sid)
		if (activeBasketId === null && !this.getHashSid()) {
			const raw = localStorage.getItem('basketActiveId');
			if (raw) {
				const parsed = Number(raw);
				if (!isNaN(parsed) && baskets.some(b => Number(b.id) === parsed)) {
					activeBasketId = parsed;
				}
			}
		}

		// Если ничего не подошло — первая корзина
		if (activeBasketId === null) {
			activeBasketId = Number(baskets[0].id);
		}

		this.basketStore.setBasketActiveId(activeBasketId);

		// === Шаг 6: Готово ===
		this.ready.set(true);
	}

	/**
	 * Читает accountId и basketId из hash → localStorage (session_${sid}).
	 */
	private readHashInfo(): { accountId: number; basketId: number | null } | null {
		if (!isPlatformBrowser(this.platformId) || typeof window === 'undefined') return null;

		const sid = this.getHashSid();
		if (!sid) return null;

		const raw = localStorage.getItem(`session_${sid}`);
		if (!raw) return null;

		try {
			const session = JSON.parse(raw);
			const userId = session?.user?.id;
			if (!userId) return null;

			return {
				accountId: Number(userId),
				basketId: session?.basketActiveId ?? null,
			};
		} catch {
			return null;
		}
	}

	private getHashSid(): string | null {
		if (typeof window === 'undefined') return null;
		const match = window.location.hash.match(/sid=([^&]+)/);
		return match?.[1] ?? null;
	}

	private applyPurpleTheme(): void {
		try {
			if (this.localStorageSyncService) {
				this.localStorageSyncService.setTheme(Theme.purple);
			} else {
				document.body.classList.add('purple');
				this.localStorageService.setItem('theme', Theme.purple);
			}
		} catch (error) {
			this.logger.warn('BootstrapService: не удалось установить тему purple', error);
		}
	}
}
