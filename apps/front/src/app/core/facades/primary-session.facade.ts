import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { LoggerService } from '../services/logger.service';
import { BasketStore } from '../../shared/store/basket-store.store';
import { SessionService } from '../services/session.service';
import { LocalStorageService } from '../services/local-storage.service';
import { UserSignalStore } from '../../shared/signal-store/user.signal-store';
import { isPlatformBrowser } from '@angular/common';

/**
 * Фасад для работы с сессиями.
 * Логика инициализации (profile → account → baskets) перенесена в BootstrapService.
 * Здесь остались только утилитарные методы.
 */
@Injectable({ providedIn: 'root' })
export class PrimarySessionFacade {
	private userStore = inject(UserSignalStore);
	private basketStore = inject(BasketStore);
	private logger = inject(LoggerService);
	private sessionService = inject(SessionService);
	private localStorage = inject(LocalStorageService);
	private platformId = inject(PLATFORM_ID);

	/**
	 * Возвращает активный basketActiveId для основного пользователя из session_ или null.
	 */
	getPrimaryActiveBasketId(): number | null {
		// Сначала из store — единственный источник истины
		const fromStore = this.basketStore.basketActiveId();
		if (fromStore !== null) return fromStore;

		try {
			const fromSignal = this.sessionService.getSession()?.basketActiveId;
			if (typeof fromSignal === 'number') return fromSignal;

			const userFromStore = this.userStore.user();
			let userId: string | null = null;

			if (userFromStore?.id) {
				userId = String(userFromStore.id);
			} else if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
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
