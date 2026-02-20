import { Injectable, computed, effect, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { ProductSearch, ProductOffer, OfferCalculated, Kit, KitWithQnt } from '@common/back-gql/graphql';
import { BasketStore } from '../../../stores';
import { GET_PRODUCT_SEARCH, GET_PRODUCT_OFFER } from '../../../graphql';

export interface OfferPageParams {
  brand: string;
  article: string;
  hitId?: number;
  productId?: number;
}

/** Контекст только для правой панели (offers): images и kits под-товара при клике на комплект/связанный. */
export interface OffersPanelContext {
  images: ProductOffer['images'];
  kits: ProductOffer['kits'];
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
 * 3. При смене корзины → effect принудительно сбрасывает все данные
 *    и перезапрашивает с новой корзиной.
 *
 * 4. selectKit / selectKitItem / selectRelatedProduct → полный productOffer по productId,
 *    заполняются _offers и _offersPanelContext (images, kits). Левая колонка не меняется.
 *
 * 5. Race condition: _requestId инкрементируется при каждом запросе.
 *    Если к моменту ответа id устарел — результат отбрасывается.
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
  private readonly _offersLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  /** Offers могут быть перезаписаны при клике на kit/kitItem. */
  private readonly _offers = signal<OfferCalculated[]>([]);

  /** Выбранный kit (null = не выбран). */
  private readonly _selectedKit = signal<Kit | null>(null);

  /** Выбранный элемент комплекта (null = не выбран). */
  private readonly _selectedKitItem = signal<KitWithQnt | null>(null);

  /** Выбранный связанный товар (альтернатива / сопутствующий / из комплексной замены). По клику загружаем его офферы, как у комплектов. */
  private readonly _selectedRelatedProduct = signal<{ productId: number; label: string } | null>(null);

  /** Контекст для правой панели: images и kits под-товара (комплект/элемент/связанный). null = используем основной productOffer. */
  private readonly _offersPanelContext = signal<OffersPanelContext | null>(null);

  /** Кэш офферов каталога по контексту (main / kit-{id} / kitItem-{id} / related-{id}) для восстановления при «Назад». basketItem приходит через overlay из BasketStore. */
  private readonly _offersCache = new Map<string, OfferCalculated[]>();

  /** Счётчик запросов для отброса устаревших ответов (race condition). */
  private _requestId = 0;

  // ── Selectors ──────────────────────────────────────────
  readonly productOffer = this._productOffer.asReadonly();
  readonly searchResult = this._searchResult.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly offersLoading = this._offersLoading.asReadonly();
  readonly error = this._error.asReadonly();

  readonly product = computed(() => this._productOffer()?.product ?? null);

  /**
   * Офферы с overlay basketItem из BasketStore.
   * BasketStore — единственный источник правды о содержимом корзины (включая WebSocket).
   * Каталог (_offers) + данные корзины объединяются при отображении.
   */
  readonly offers = computed(() => {
    const catalogOffers = this._offers();
    const basketOffers = this.basketStore.activeBasket()?.offers ?? [];
    const byOfferId = new Map(
      basketOffers
        .filter((o) => o.basketItem != null)
        .map((o) => [o.id, o.basketItem])
    );

    return catalogOffers.map((offer) => {
      const basketItem = byOfferId.get(offer.id) ?? undefined;
      return {
        ...offer,
        basketItem,
      };
    });
  });

  readonly inCatalogs = computed(() => this._productOffer()?.inCatalogs ?? false);
  readonly images = computed(() => this._productOffer()?.images ?? []);
  readonly alternatives = computed(() => this._productOffer()?.alternatives ?? []);
  readonly associated = computed(() => this._productOffer()?.associated ?? []);
  readonly complexReplaces = computed(() => this._productOffer()?.complexReplaces ?? []);
  readonly kits = computed(() => this._productOffer()?.kits ?? []);

  /** Для правой панели: при выборе комплекта/связанного — images под-товара, иначе основной товар. */
  readonly offersPanelImages = computed(
    () => this._offersPanelContext()?.images ?? this._productOffer()?.images ?? [],
  );
  /** Для правой панели и модалки комплектов: при выборе комплекта/связанного — kits под-товара, иначе основной товар. */
  readonly offersPanelKits = computed(
    () => this._offersPanelContext()?.kits ?? this._productOffer()?.kits ?? [],
  );

  readonly selectedKit = this._selectedKit.asReadonly();
  readonly selectedKitItem = this._selectedKitItem.asReadonly();
  readonly selectedRelatedProduct = this._selectedRelatedProduct.asReadonly();
  readonly isReady = computed(() => !!this._productOffer() && !this._loading());

  /** true если смотрим offers основного товара (не kit, не kit item, не связанный товар). */
  readonly isMainProduct = computed(
    () =>
      this._selectedKit() === null &&
      this._selectedKitItem() === null &&
      this._selectedRelatedProduct() === null,
  );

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

        // Принудительный сброс всех данных при каждом вызове effect
        // (смена корзины, смена params)
        this.resetState();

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
    this._loading.set(true);
    // Записываем → effect сработает
    this._params.set({ ...params });
  }

  /**
   * Клик по kit: сохраняет текущие офферы в кэш, перезапрашивает offers по productId кита.
   */
  selectKit(kit: Kit): void {
    this.saveOffersToCache();
    this._selectedKit.set(kit);
    this._selectedKitItem.set(null);
    this._selectedRelatedProduct.set(null);
    this.fetchSubProductOffers(kit.id, `kit-${kit.id}`, `kit ${kit.brand} ${kit.oem}`);
  }

  /**
   * Клик по элементу комплекта (KitWithQnt).
   * Сохраняет текущие офферы в кэш, загружает offers для item.
   */
  selectKitItem(item: KitWithQnt): void {
    this.saveOffersToCache();
    this._selectedKit.set(null);
    this._selectedKitItem.set(item);
    this._selectedRelatedProduct.set(null);
    this.fetchSubProductOffers(item.id, `kitItem-${item.id}`, `kitItem ${item.brand} ${item.oem}`);
  }

  /**
   * Клик по связанному товару (альтернатива, сопутствующий, из комплексной замены).
   * Запрашивает полный productOffer по productId (как при клике на комплект): offers, images, kits для правой панели. Левая колонка не меняется.
   */
  selectRelatedProduct(productId: number, label: string): void {
    this.saveOffersToCache();
    this._selectedKit.set(null);
    this._selectedKitItem.set(null);
    this._selectedRelatedProduct.set({ productId, label });
    this.fetchSubProductOffers(productId, `related-${productId}`, label);
  }

  /**
   * Возврат к основному товару: восстанавливает offers из кэша или из productOffer.
   * basketItem для отображения приходит через overlay из BasketStore.
   */
  resetToMainProduct(): void {
    this._selectedKit.set(null);
    this._selectedKitItem.set(null);
    this._selectedRelatedProduct.set(null);
    this._offersPanelContext.set(null);
    const cached = this._offersCache.get('main');
    this._offers.set(cached ?? this._productOffer()?.offers ?? []);
    this._error.set(null);
    console.log('[NEW] ProductOfferStore — reset to main product offers');
  }

  // ── Private ────────────────────────────────────────────

  /**
   * Принудительный сброс всех данных.
   * Вызывается из effect при любом изменении (смена корзины, смена params).
   */
  private resetState(): void {
    this._productOffer.set(null);
    this._searchResult.set(null);
    this._offers.set([]);
    this._selectedKit.set(null);
    this._selectedKitItem.set(null);
    this._selectedRelatedProduct.set(null);
    this._offersPanelContext.set(null);
    this._offersCache.clear();
    this._error.set(null);
    this._offersLoading.set(false);
  }

  private getCurrentOffersCacheKey(): string {
    const related = this._selectedRelatedProduct();
    if (related) return `related-${related.productId}`;
    const item = this._selectedKitItem();
    if (item) return `kitItem-${item.id}`;
    const kit = this._selectedKit();
    if (kit) return `kit-${kit.id}`;
    return 'main';
  }

  private saveOffersToCache(): void {
    const key = this.getCurrentOffersCacheKey();
    this._offersCache.set(key, [...this._offers()]);
  }

  /**
   * Полный цикл: productSearch (если нужен) → productOffer.
   * Вызывается только из effect, только когда basket готов.
   */
  private async execute(params: OfferPageParams, basketId: number): Promise<void> {
    const requestId = ++this._requestId;
    this._loading.set(true);

    try {
      let hitId = params.hitId ?? null;
      let productId = params.productId ?? null;

      // Если hitId/productId не переданы (прямой URL) — productSearch
      if (!hitId || !productId) {
        console.log('[NEW] ProductOfferStore — productSearch:', params.article, params.brand);
        const searchResults = await this.fetchProductSearch(params.article, params.brand);

        if (this._requestId !== requestId) return; // устарел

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
      const productOffer = await this.fetchProductOffer(productId, hitId, basketId);

      if (this._requestId !== requestId) return; // устарел

      this._productOffer.set(productOffer);
      const offers = productOffer?.offers ?? [];
      this._offers.set(offers);
      this._offersCache.set('main', offers);

      if (productOffer) {
        console.log('[NEW] ProductOfferStore — loaded:', productOffer.product?.brand, productOffer.product?.oem, '| offers:', productOffer.offers?.length);
      }

    } catch (err) {
      if (this._requestId !== requestId) return;
      console.error('[NEW] ProductOfferStore — error:', err);
      this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки товара');
    } finally {
      if (this._requestId === requestId) {
        this._loading.set(false);
      }
    }
  }

  /**
   * Общий метод для selectKit, selectKitItem и selectRelatedProduct.
   * Загружает полный productOffer по productId: заполняет _offers и _offersPanelContext (images, kits) для правой панели. _productOffer не трогаем.
   */
  private async fetchSubProductOffers(
    productId: number,
    resultCacheKey: string,
    label: string,
  ): Promise<void> {
    const basketId = this.basketStore.activeBasketId();
    if (!basketId) return;

    const po = this._productOffer();
    if (!po) return;

    const requestId = ++this._requestId;

    this._offersLoading.set(true);
    this._error.set(null);

    try {
      // По клику на комплект/связанный: запрос без hitId — hit создаётся на бэкенде по клику
      console.log('[NEW] ProductOfferStore — fetchSubProductOffers:', label, '| productId:', productId, '(no hitId)');
      const productOffer = await this.fetchProductOffer(productId, undefined, Number(basketId));

      if (this._requestId !== requestId) return; // устарел

      const offers = productOffer?.offers ?? [];
      this._offers.set(offers);
      this._offersCache.set(resultCacheKey, offers);
      this._offersPanelContext.set(
        productOffer
          ? {
              images: productOffer.images ?? [],
              kits: productOffer.kits ?? [],
            }
          : null,
      );
      console.log('[NEW] ProductOfferStore — sub-product loaded: offers:', offers.length, ', images:', productOffer?.images?.length ?? 0, ', kits:', productOffer?.kits?.length ?? 0);
    } catch (err) {
      if (this._requestId !== requestId) return;
      console.error('[NEW] ProductOfferStore — fetchSubProductOffers error:', err);
      this._error.set(err instanceof Error ? err.message : 'Ошибка загрузки предложений');
    } finally {
      if (this._requestId === requestId) {
        this._offersLoading.set(false);
      }
    }
  }

  // ── GraphQL queries (one-shot через apollo.query) ─────

  private async fetchProductSearch(query: string, brand?: string): Promise<ProductSearch[]> {
    const variables: Record<string, unknown> = { query };
    if (brand) {
      variables['brand'] = brand;
    }

    const result = await firstValueFrom(
      this.apollo.query<{ productSearch: ProductSearch[] }>({
        query: GET_PRODUCT_SEARCH,
        variables,
        fetchPolicy: 'network-only',
      }),
    );

    return result.data?.productSearch ?? [];
  }

  private async fetchProductOffer(
    productId: number,
    hitId: number | undefined,
    basketId: number,
  ): Promise<ProductOffer | null> {
    const variables: { productId: number; hitId?: number; basketId: number } = {
      productId,
      basketId,
    };
    if (hitId != null) {
      variables.hitId = hitId;
    }
    console.log('[NEW] ProductOfferStore — fetchProductOffer: productId=', productId, ', hitId=', hitId ?? '(create by click)', ', basketId=', basketId);

    const result = await firstValueFrom(
      this.apollo.query<{ productOffer: ProductOffer }>({
        query: GET_PRODUCT_OFFER,
        variables,
        fetchPolicy: 'network-only',
      }),
    );

    return result.data?.productOffer ?? null;
  }
}
