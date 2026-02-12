import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductSearch, ProductOffer } from '@common/back-gql/graphql';
import { BasketStore } from '../../../stores';
import { GET_PRODUCT_SEARCH, GET_PRODUCT_OFFER } from '../../../graphql';

export interface OfferPageParams {
  brand: string;
  article: string;
  hitId?: number;
  productId?: number;
}

/**
 * ProductOfferStore — уровень OfferPage.
 *
 * Поток данных:
 * 1. OfferPage вызывает load(brand, article, hitId?, productId?)
 *    → записывает параметры в сигналы. Никаких запросов.
 *
 * 2. effect следит за: _params + basketStore.activeBasketId
 *    → пока basket не готов — ничего не делает
 *    → basket готов:
 *      a) если hitId/productId есть (из Header) → сразу productOffer
 *      b) если нет → productSearch(article, brand) → productOffer
 *
 * 3. При смене корзины → effect перезапускается → перезапрос
 *
 * Ничего не вызывается пока нет basket.
 */
@Injectable()
export class ProductOfferStore {
  private readonly apollo = inject(Apollo);
  private readonly basketStore = inject(BasketStore);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // ── Входные параметры (из load) ────────────────────────
  private readonly _params = signal<OfferPageParams | null>(null);

  // ── State ──────────────────────────────────────────────
  private readonly _productOffer = signal<ProductOffer | null>(null);
  private readonly _searchResult = signal<ProductSearch | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // ── Selectors ──────────────────────────────────────────
  readonly productOffer = this._productOffer.asReadonly();
  readonly searchResult = this._searchResult.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  readonly product = computed(() => this._productOffer()?.product ?? null);
  readonly offers = computed(() => this._productOffer()?.offers ?? []);
  readonly images = computed(() => this._productOffer()?.images ?? []);
  readonly alternatives = computed(() => this._productOffer()?.alternatives ?? []);
  readonly kits = computed(() => this._productOffer()?.kits ?? []);
  readonly isReady = computed(() => !!this._productOffer() && !this._loading());

  constructor() {
    if (this.isBrowser) {
      effect(() => {
        const params = this._params();
        const basketId = this.basketStore.activeBasketId();

        // Пока нет параметров или нет корзины — ничего не делаем
        if (!params || !basketId) return;

        console.log('[NEW] ProductOfferStore effect — params:', params.brand, params.article,
          '| basketId:', basketId,
          '| hitId:', params.hitId, '| productId:', params.productId);

        this.execute(params, Number(basketId));
      });
    }
  }

  // ── Actions ────────────────────────────────────────────

  /**
   * Устанавливает параметры страницы. Запросы не делает.
   * Effect среагирует и запустит цепочку когда basket будет готов.
   */
  load(params: OfferPageParams): void {
    this._productOffer.set(null);
    this._searchResult.set(null);
    this._error.set(null);
    this._loading.set(true);

    // Записываем → effect сработает
    this._params.set({ ...params });
  }

  // ── Private ────────────────────────────────────────────

  /**
   * Полный цикл: productSearch (если нужен) → productOffer.
   * Вызывается только из effect, только когда basket готов.
   */
  private async execute(params: OfferPageParams, basketId: number): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    this._productOffer.set(null);

    try {
      let hitId = params.hitId ?? null;
      let productId = params.productId ?? null;

      // Если hitId/productId не переданы (прямой URL) — productSearch
      if (!hitId || !productId) {
        console.log('[NEW] ProductOfferStore — productSearch:', params.article, params.brand);
        const searchResults = await this.fetchProductSearch(params.article, params.brand);

        if (searchResults.length === 0) {
          this._error.set('Товар не найден');
          this._loading.set(false);
          return;
        }

        const firstResult = searchResults[0];
        this._searchResult.set(firstResult);
        hitId = firstResult.hitId;
        productId = firstResult.id;
        console.log('[NEW] ProductOfferStore — search result: hitId=', hitId, ', productId=', productId);
      } else {
        console.log('[NEW] ProductOfferStore — from state: hitId=', hitId, ', productId=', productId);
      }

      // productOffer — всегда с basketId
      await this.fetchProductOffer(productId, hitId, basketId);

    } catch (err) {
      console.error('[NEW] ProductOfferStore — error:', err);
      this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки товара');
    } finally {
      this._loading.set(false);
    }
  }

  private async fetchProductSearch(query: string, brand?: string): Promise<ProductSearch[]> {
    const variables: Record<string, unknown> = { query };
    if (brand) {
      variables['brand'] = brand;
    }

    const result$ = this.apollo
      .watchQuery<{ productSearch: ProductSearch[] }>({
        query: GET_PRODUCT_SEARCH,
        variables,
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data?.productSearch ?? []),
      );

    return firstValueFrom(result$);
  }

  private async fetchProductOffer(
    productId: number,
    hitId: number,
    basketId: number,
  ): Promise<void> {
    console.log('[NEW] ProductOfferStore — fetchProductOffer: productId=', productId, ', hitId=', hitId, ', basketId=', basketId);

    const result$ = this.apollo
      .watchQuery<{ productOffer: ProductOffer }>({
        query: GET_PRODUCT_OFFER,
        variables: { productId, hitId, basketId },
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data?.productOffer ?? null),
      );

    const productOffer = await firstValueFrom(result$);
    this._productOffer.set(productOffer);

    if (productOffer) {
      console.log('[NEW] ProductOfferStore — loaded:', productOffer.product?.brand, productOffer.product?.oem, '| offers:', productOffer.offers?.length);
    }
  }
}
