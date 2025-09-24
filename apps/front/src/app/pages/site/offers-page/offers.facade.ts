import { Injectable, signal, computed, DestroyRef, inject } from '@angular/core';
import { OffersService } from './services/offers.service';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { ProductOffer, ProductSearch } from '@common/back-gql/graphql';
import { concatMap, catchError, switchMap } from 'rxjs/operators';
import { of, EMPTY } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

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
	private refreshBusSig = signal<number>(0);
	private destroyRef = inject(DestroyRef);

	constructor(
		private readonly offersService: OffersService,
		private readonly localStorageSyncService: LocalStorageSyncService,
	) {
		// Stream обработки actionSig с авто-отменой
		toObservable(this.actionSig)
			.pipe(
				switchMap(action => {
					if (!action) return EMPTY;
					const resolvedBasketId = this.localStorageSyncService.basketActiveId();
					if (!resolvedBasketId || resolvedBasketId.toString().trim() === '') {
						this.errorSig.set('Не выбрана корзина');
						return EMPTY;
					}
					const basketId = String(
						action.type === 'loadByIds' && action.basketId
							? action.basketId
							: resolvedBasketId,
					);

					if (action.type === 'searchByOem') {
						return this.offersService.getProductSearch(action.oem).pipe(
							concatMap((products: ProductSearch[]) => {
								const first = products?.[0];
								if (!first) throw new Error('Товар не найден');
								const productId = String(first.id);
								const hitId = String(first.hitId);
								this.lastRequest = { productId, hitId, basketId };
								return this.offersService.getProductOfferList(
									productId,
									hitId,
									basketId,
								);
							}),
							catchError(error => {
								this.errorSig.set(
									error?.message || 'Произошла ошибка при загрузке данных',
								);
								return of(null);
							}),
						);
					}

					if (action.type === 'loadByIds') {
						const productId = action.productId;
						const hitId = action.hitId;
						this.lastRequest = { productId, hitId, basketId };
						return this.offersService
							.getProductOfferList(productId, hitId, basketId)
							.pipe(
								catchError(error => {
									this.errorSig.set(
										error?.message || 'Произошла ошибка при загрузке данных',
									);
									return of(null);
								}),
							);
					}

					if (action.type === 'refresh') {
						if (!this.lastRequest) {
							this.errorSig.set('Нет данных для обновления');
							return EMPTY;
						}
						const { productId, hitId, basketId: lastBasketId } = this.lastRequest;
						return this.offersService
							.getProductOfferList(productId, hitId, lastBasketId)
							.pipe(
								catchError(error => {
									this.errorSig.set(
										error?.message || 'Произошла ошибка при загрузке данных',
									);
									return of(null);
								}),
							);
					}

					return EMPTY;
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(result => this.productOfferSig.set(result));

		// Stream обновлений по refreshBusSig + lastRequest
		toObservable(this.refreshBusSig)
			.pipe(
				switchMap(() => {
					if (!this.lastRequest) return EMPTY;
					const { productId, hitId, basketId } = this.lastRequest;
					const resolvedBasketId = this.localStorageSyncService.basketActiveId();
					const effectiveBasketId = String(resolvedBasketId ?? basketId);
					this.lastRequest = { productId, hitId, basketId: effectiveBasketId };
					return this.offersService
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
						);
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(result => this.productOfferSig.set(result));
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
		this.refreshBusSig.set(this.refreshBusSig() + 1);
	}
}
