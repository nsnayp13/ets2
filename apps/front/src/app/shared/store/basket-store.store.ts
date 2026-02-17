import { inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';
import { SessionService } from '../../core/services/session.service';
import { firstValueFrom } from 'rxjs';

/**
 * Единый store корзин.
 *
 * Данные устанавливаются BootstrapService при инициализации.
 * Не содержит effects — вся оркестрация в BootstrapService.
 */
@Injectable({ providedIn: 'root' })
export class BasketStore {
	private readonly sessionService = inject(SessionService);
	private readonly apollo = inject(Apollo);

	readonly baskets = signal<BasketModel[]>([]);
	readonly basketActiveId = signal<number | null>(null);
	readonly sum = signal<number | null>(null);
	/** Офферы (товары) активной корзины. */
	readonly offers = signal<OfferCalculated[]>([]);

	/**
	 * Устанавливает активную корзину. Единственная точка записи basketActiveId.
	 * Персистентность: session_${sid} при sid в URL, иначе localStorage.basketActiveId.
	 * Офферы берутся из baskets в памяти.
	 */
	setBasketActiveId(basketId: number | null): void {
		this.basketActiveId.set(basketId);

		// Персистентность
		if (typeof window !== 'undefined') {
			const hasSid = window.location.hash.includes('sid=');
			if (hasSid) {
				if (basketId !== null) {
					this.sessionService.updateCurrentUserBasketActiveId(basketId);
				} else {
					this.sessionService.updateDataCurrentSession({ basketActiveId: undefined });
				}
			} else {
				if (basketId !== null) {
					localStorage.setItem('basketActiveId', String(basketId));
				} else {
					localStorage.removeItem('basketActiveId');
				}
			}
		}

		// Синхронизируем offers из baskets в памяти
		if (basketId !== null) {
			const activeBasket = this.baskets().find(b => Number(b.id) === basketId);
			if (activeBasket && Array.isArray(activeBasket.offers)) {
				this.offers.set(activeBasket.offers);
				this.setSum(activeBasket.sum ?? null);
			}
		} else {
			this.offers.set([]);
			this.setSum(null);
		}
	}

	/**
	 * Обновляет сумму корзины и синхронизирует с сессией.
	 */
	setSum(sum: number | null): void {
		const next = sum !== null && !isNaN(Number(sum)) ? Number(sum) : null;
		if (this.sum() === next) return;
		this.sum.set(next);
		this.sessionService.updateDataCurrentSession({ basketSum: next ?? undefined });
	}

	/**
	 * Перезагружает корзины (после add/remove товара).
	 * Возвращает Promise для await'а.
	 */
	async reloadBaskets(): Promise<void> {
		try {
			const result = await firstValueFrom(
				this.apollo.watchQuery<{ baskets: BasketModel[] }>({
					query: GET_BASKETS,
					fetchPolicy: 'network-only',
				}).valueChanges,
			);
			const baskets = result.data?.baskets || [];
			this.baskets.set(baskets);

			// Обновляем offers для активной корзины
			const activeId = this.basketActiveId();
			if (activeId !== null) {
				const activeBasket = baskets.find(b => Number(b.id) === activeId);
				if (activeBasket && Array.isArray(activeBasket.offers)) {
					this.offers.set(activeBasket.offers);
					this.setSum(activeBasket.sum ?? null);
				}
			}
		} catch {
			// Ошибка перезагрузки — не критично
		}
	}

	/**
	 * Сбрасывает все данные (при logout / смене account).
	 */
	clear(): void {
		this.baskets.set([]);
		this.basketActiveId.set(null);
		this.offers.set([]);
		this.sum.set(null);
	}
}
