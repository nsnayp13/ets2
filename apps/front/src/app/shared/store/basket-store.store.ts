import { effect, inject, Injectable, signal, DestroyRef } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { SessionService } from '../../core/services/session.service';
import { CartStore } from '../../pages/site/cart-page/store/cart.store';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

// проверить и удалить
@Injectable({ providedIn: 'root' })
export class BasketStore {
	readonly localStorageSyncService = inject(LocalStorageSyncService);
	sessionService = inject(SessionService);
	private destroyRef = inject(DestroyRef);
	private cartStore = inject(CartStore);

	readonly baskets = signal<BasketModel[]>([]);
	private basketsSub?: Subscription;

	constructor(private apollo: Apollo) {
		effect(() => {
			// Тречим только идентификатор пользователя, чтобы не перезапускать при любом изменении сессии
			const userId = this.sessionService.getSession()?.user?.id ?? null;
			// Если пользователь отсутствует, чистим корзины и выходим
			if (!userId) {
				this.baskets.set([]);
				return;
			}
			this.loadBaskets();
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

				// --- Корректный выбор корзины по умолчанию ---
				// Получаем текущий basketActiveId из сессии пользователя (не localStorage)
				const currentId = this.sessionService.getSession()?.basketActiveId ?? null;
				const exists = baskets.some(b => Number(b.id) === Number(currentId));

				// Если basketActiveId не задан или невалиден — выбираем первую корзину
				if (!currentId || !exists) {
					if (baskets.length > 0) {
						// Устанавливаем basketActiveId только в сессии пользователя
						const firstId = Number(baskets[0].id);
						this.localStorageSyncService.setBasketActiveId(firstId);
						// И сразу подгружаем офферы, чтобы зафиксировать сумму корзины в сторе
						this.cartStore.loadOffersByBasketId(firstId);
					}
				}
			});
	}
}
