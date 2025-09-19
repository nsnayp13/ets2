import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';
import { SessionService } from '../../core/services/session.service';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';

/**
 * Локальное состояние корзины в приложении (signal store).
 * Хранит активную корзину, сумму и количество товаров.
 */
interface BasketState {
	basketActiveId: number | null;
	sum: number | null;
	totalCartQuantity: number;
}

export const BasketSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<BasketState>({
		basketActiveId: null,
		sum: null,
		totalCartQuantity: 0,
	}),
	withMethods(store => {
		const sessionService = inject(SessionService) as SessionService;
		const localStorageSync = inject(LocalStorageSyncService) as LocalStorageSyncService;

		// Инициализация sum из сессии при старте
		const sumFromSession = sessionService.getSession()?.basketSum ?? null;
		if (sumFromSession !== null && !isNaN(Number(sumFromSession))) {
			patchState(store, { sum: Number(sumFromSession) });
		}

		return {
			/**
			 * Устанавливает активную корзину в локальном состоянии.
			 * Не выполняет запросов и побочных эффектов.
			 */
			setBasketActiveId(id: number) {
				patchState(store, { basketActiveId: id });
			},
			/**
			 * Обновляет сумму корзины в сторе и синхронизирует её с текущей сессией пользователя.
			 * Выполняет ранний выход, если значение не изменилось (предотвращение циклов/лишних апдейтов).
			 */
			setSum(sum: number | null) {
				const current = store.sum();
				const next = sum !== null && !isNaN(Number(sum)) ? Number(sum) : null;
				if (current === next) return; // избегаем лишних апдейтов/циклов
				patchState(store, { sum: next });
				// Пишем сумму в текущую сессию (по sid/user), а не глобально
				sessionService.updateDataCurrentSession({ basketSum: next ?? undefined });
			},
			/**
			 * Устанавливает количество товаров (агрегированное) без побочных эффектов.
			 */
			setTotalCartQuantity(quantity: number) {
				patchState(store, { totalCartQuantity: quantity });
			},
			/**
			 * Плейсхолдер: обновление количества товаров теперь делается через GraphQL.
			 */
			updateTotalCartQuantity() {
				// Обновление количества товаров теперь происходит через GraphQL
			},
			/**
			 * Синхронизирует локальное состояние из сессии и LocalStorageSyncService.
			 * Используется при старте/восстановлении.
			 */
			syncFromLocalStorage() {
				// Получаем basketId из сессии текущего пользователя, фоллбек — из сигнала LocalStorageSyncService
				const sessionBasketId = sessionService.getSession()?.basketActiveId ?? null;
				const id = sessionBasketId ?? localStorageSync.basketActiveId();
				patchState(store, { basketActiveId: id ? Number(id) : null });
				// Сумма корзины — из сессии
				const sum = sessionService.getSession()?.basketSum ?? null;
				patchState(store, { sum: sum !== null ? Number(sum) : null });
			},
			/**
			 * Инициализирует активную корзину и сумму на старте, а также подгружает офферы корзины.
			 */
			initSumOnStartup(cartStore: CartStore) {
				const sessionBasketId = sessionService.getSession()?.basketActiveId ?? null;
				const id = sessionBasketId ?? localStorageSync.basketActiveId();
				if (id) {
					patchState(store, { basketActiveId: Number(id) });
					cartStore.loadOffersByBasketId(Number(id));
				}
				// Инициализация суммы из сессии
				const sum = sessionService.getSession()?.basketSum ?? null;
				if (sum !== null && !isNaN(Number(sum))) {
					patchState(store, { sum: Number(sum) });
				}
			},
		};
	}),
);
