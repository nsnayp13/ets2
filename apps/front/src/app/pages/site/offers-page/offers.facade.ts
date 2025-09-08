import { Injectable, effect, signal, computed } from '@angular/core';
import { OffersService } from './services/offers.service';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { ProductOffer, ProductSearch } from '@common/back-gql/graphql';
import { concatMap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

type OffersAction =
	| { type: 'searchByOem'; oem: string }
	| { type: 'loadByIds'; productId: string; hitId: string; basketId?: string }
	| { type: 'refresh' };

interface LastRequestContext {
	productId: string;
	hitId: string;
	basketId: string;
}

@Injectable({ providedIn: 'root' })
export class OffersFacade {
	public actionSig = signal<OffersAction | null>(null);
	public actionNameSig = computed<string | null>(() => this.actionSig()?.type ?? null);

	public productOfferSig = signal<ProductOffer | null>(null);
	public errorSig = signal<string | null>(null);
	private lastRequest: LastRequestContext | null = null;
	// Центральный триггер обновлений последнего запроса
	private refreshBusSig = signal<number>(0);

	constructor(
		private readonly offersService: OffersService,
		private readonly localStorageSyncService: LocalStorageSyncService,
	) {
		// Эффект для обработки действий через сигнал
		effect(() => {
			const action = this.actionSig();
			if (!action) return;

			this.executeAction(action);
		});

		// Центральное обновление по триггеру и смене аккаунта
		effect(() => {
			// зависимость на внешний триггер
			this.refreshBusSig();

			if (!this.lastRequest) return;

			const { productId, hitId, basketId } = this.lastRequest;
			const resolvedBasketId = this.localStorageSyncService.basketActiveId();
			const effectiveBasketId = String(resolvedBasketId ?? basketId);
			this.lastRequest = { productId, hitId, basketId: effectiveBasketId };

			this.offersService
				.getProductOfferList(productId, hitId, effectiveBasketId)
				.pipe(
					catchError(error => {
						if (error?.message?.includes('Hit limit out of available range')) {
							this.errorSig.set(
								'Лимит в поиске превышен. Обратитесь к администратору.',
							);
						} else if (error?.message?.includes('Account has no access')) {
							this.errorSig.set(
								'Нет доступа к предложениям, обратитесь к администратору',
							);
						} else {
							this.errorSig.set(
								error?.message || 'Произошла ошибка при загрузке данных',
							);
						}
						return of(null);
					}),
				)
				.subscribe(result => {
					this.productOfferSig.set(result);
				});
		});
	}

	private executeAction(action: OffersAction): void {
		const resolvedBasketId = this.localStorageSyncService.basketActiveId();
		if (!resolvedBasketId || resolvedBasketId.toString().trim() === '') {
			this.errorSig.set('Не выбрана корзина');
			return;
		}

		const basketId = String(
			action.type === 'loadByIds' && action.basketId ? action.basketId : resolvedBasketId,
		);

		let request$;

		if (action.type === 'searchByOem') {
			request$ = this.offersService.getProductSearch(action.oem).pipe(
				concatMap((products: ProductSearch[]) => {
					const first = products?.[0];
					if (!first) {
						throw new Error('Товар не найден');
					}
					const productId = String(first.id);
					const hitId = String(first.hitId);
					this.lastRequest = { productId, hitId, basketId };
					return this.offersService.getProductOfferList(productId, hitId, basketId);
				}),
			);
		} else if (action.type === 'loadByIds') {
			const productId = action.productId;
			const hitId = action.hitId;
			this.lastRequest = { productId, hitId, basketId };
			request$ = this.offersService.getProductOfferList(productId, hitId, basketId);
		} else if (action.type === 'refresh') {
			if (!this.lastRequest) {
				this.errorSig.set('Нет данных для обновления');
				return;
			}
			const { productId, hitId, basketId: lastBasketId } = this.lastRequest;
			request$ = this.offersService.getProductOfferList(productId, hitId, lastBasketId);
		} else {
			this.errorSig.set('Неизвестное действие');
			return;
		}

		request$
			.pipe(
				catchError(error => {
					// Обработка ошибки "Hit limit out of available range"
					if (error?.message?.includes('Hit limit out of available range')) {
						this.errorSig.set('Лимит в поиске превышен. Обратитесь к администратору.');
					} else if (error?.message?.includes('Account has no access')) {
						this.errorSig.set(
							'Нет доступа к предложениям, обратитесь к администратору',
						);
					} else {
						this.errorSig.set(error?.message || 'Произошла ошибка при загрузке данных');
					}
					return of(null);
				}),
			)
			.subscribe(result => {
				this.productOfferSig.set(result);
			});
	}

	dispatch(action: OffersAction): void {
		this.actionSig.set(action);
	}

	searchByOem(oem: string): void {
		this.dispatch({ type: 'searchByOem', oem });
	}

	loadByIds(productId: string, hitId: string, basketId?: string): void {
		this.dispatch({ type: 'loadByIds', productId, hitId, basketId });
	}

	refresh(): void {
		// Триггерим централизованное обновление последнего запроса
		this.refreshBusSig.set(this.refreshBusSig() + 1);
	}
}
