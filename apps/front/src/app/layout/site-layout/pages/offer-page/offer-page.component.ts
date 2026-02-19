import { Component, OnInit, inject, DestroyRef, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Kit, KitWithQnt, OfferCalculated, StockType } from '@common/back-gql/graphql';
import { DrawerModule } from 'primeng/drawer';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { ProductOfferStore } from './stores/product-offer.store';
import { AccountStore, BasketStore } from '../..';
import { OfferOffersPanelComponent, type KitBadgeFlags } from './offer-offers-panel/offer-offers-panel.component';
import { OfferKitsPanelComponent } from './offer-kits-panel/offer-kits-panel.component';
import { OfferAssociatedPanelComponent } from './offer-associated-panel/offer-associated-panel.component';
import { OfferComplexReplacesPanelComponent } from './offer-complex-replaces-panel/offer-complex-replaces-panel.component';
import { OfferAlternativesPanelComponent } from './offer-alternatives-panel/offer-alternatives-panel.component';
import type { ProductClickPayload } from './offer-associated-panel/offer-associated-panel.component';
import { CatalogTreeComponent } from '../../../../shared/modules/catalog-tree/catalog-tree.component';
import { CatalogFacade } from '../../../../shared/facades/catalog.facade';
import { CatalogProductsStore } from '../../../../shared/signal-store/catalog-products.signal-store';

/**
 * Offer Page — страница товара с офферами.
 *
 * Layout:
 * - Сверху: фото + информация о товаре
 * - Слева: комплекты (kits)
 * - Справа: предложения (offers)
 *
 * При клике на kit — offers перезагружаются по kit.id (offersCalculated).
 */
@Component({
  selector: 'app-offer-page',
  standalone: true,
  imports: [
    CommonModule,
    DrawerModule,
    DialogModule,
    ButtonModule,
    OfferOffersPanelComponent,
    OfferKitsPanelComponent,
    OfferAssociatedPanelComponent,
    OfferComplexReplacesPanelComponent,
    OfferAlternativesPanelComponent,
    CatalogTreeComponent,
  ],
  providers: [ProductOfferStore],
  template: `
    <div class="max-w-7xl mx-auto">
      @if (store.loading()) {
        <p class="text-gray-500 py-8">Загрузка...</p>
      } @else if (store.error()) {
        <div class="px-4 py-3 bg-red-50 rounded-lg text-red-800 mb-4">
          {{ store.error() }}
        </div>
      } @else if (store.isReady()) {

        <!-- Заголовок товара -->
        <div class="mb-4">
          <h1 class="text-2xl font-semibold">{{ store.product()?.brand }} {{ store.product()?.oem }}</h1>
          <p class="text-gray-500 mt-1">{{ store.product()?.name }}</p>
          <div class="flex flex-wrap items-center gap-4 mt-2">
            <div class="flex gap-6 text-sm text-gray-500">
              <span>Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong></span>
              <span>Корзина: <strong class="text-gray-800">{{ basketTitle() }}</strong></span>
            </div>
            @if (store.inCatalogs()) {
              <button
                pButton
                type="button"
                label="Каталоги"
                icon="pi pi-book"
                class="p-button-outlined p-button-sm"
                (click)="openCatalogModal()"
              ></button>
            }
          </div>
        </div>

        <!-- Основной layout: слева фото + комплекты (скрыто на мобильной), справа offers на всю ширину -->
        <div class="flex flex-col md:flex-row gap-6">
          <!-- Левая колонка: фото над комплектами — скрыта на мобильной -->
          <div class="hidden md:flex w-64 shrink-0 flex-col gap-4">
            @if (store.images().length > 0) {
              <div class="flex flex-col gap-2">
                <!-- Главное фото -->
                <img
                  [src]="'https://api.etsgroup.ru/productImages' + (store.images()[selectedImageIndex()]?.path ?? '')"
                  [alt]="store.product()?.name"
                  class="w-full aspect-square rounded-xl border border-gray-200 object-cover bg-gray-50"
                />
                <!-- Миниатюры -->
                <div class="flex flex-wrap gap-1.5">
                  @for (img of store.images(); track img.id; let i = $index) {
                    <button
                      type="button"
                      class="shrink-0 w-12 h-12 rounded-lg border-2 overflow-hidden transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400"
                      [class.border-blue-500]="selectedImageIndex() === i"
                      [class.border-gray-200]="selectedImageIndex() !== i"
                      (click)="selectedImageIndex.set(i)"
                    >
                      <img
                        [src]="'https://api.etsgroup.ru/productImages' + img.path"
                        [alt]="store.product()?.name"
                        class="w-full h-full object-cover"
                      />
                    </button>
                  }
                </div>
              </div>
            }

            @if (store.kits().length > 0) {
              <app-offer-kits-panel
              [kits]="store.kits()"
              [mainProduct]="{ brand: store.product()?.brand ?? null, oem: store.product()?.oem ?? null }"
              [selectedKit]="store.selectedKit()"
              [selectedKitItem]="store.selectedKitItem()"
              [isMainProduct]="store.isMainProduct()"
              (selectKit)="onSelectKit($event)"
              (selectKitItem)="onSelectKitItem($event)"
              (resetToMainProduct)="store.resetToMainProduct()"
            />
            }

            @if (store.associated().length > 0) {
              <app-offer-associated-panel
                [items]="store.associated()"
                (productClick)="onProductClick($event)"
              />
            }

            @if (store.complexReplaces().length > 0) {
              <app-offer-complex-replaces-panel
                [items]="store.complexReplaces()"
                (productClick)="onProductClick($event)"
              />
            }

            @if (store.alternatives().length > 0) {
              <app-offer-alternatives-panel
                [items]="store.alternatives()"
                (productClick)="onProductClick($event)"
              />
            }

          </div>

          <!-- Правая панель: offers -->
          <div class="flex-1 min-w-0 flex flex-col gap-0">
            <app-offer-offers-panel
              [offers]="store.offers()"
              [offersLoading]="store.offersLoading()"
              [headerTitle]="offersPanelTitle()"
              [showBackButton]="!store.isMainProduct()"
              [productImages]="store.offersPanelImages()"
              [kitBadgeByProductId]="kitBadgeByProductId()"
              (back)="store.resetToMainProduct()"
              (badgeClick)="openKitBadgeModal($event)"
              (openCatalog)="openCatalogModalForProduct($event)"
              (addToBasket)="onAddToBasket($event)"
              (removeFromBasket)="onRemoveFromBasket($event)"
            />
          </div> 
        </div>

        <!-- Drawer: комплекты, отфильтрованные по productId (комплект или входит в комплект) -->
        <p-drawer
          [header]="kitBadgeModalTitle()"
          [visible]="kitBadgeModalPayload() !== null"
          position="left"
          styleClass="!w-full md:!w-[42rem]"
          (visibleChange)="onKitBadgeModalVisibleChange($event)"
        >
          <div class="flex flex-col gap-3">
            @for (kit of filteredKitsForModal(); track kit.id) {
              <div class="border border-gray-200 rounded-lg p-3">
                <div class="flex items-center gap-2 flex-wrap">
                  <i
                    class="fas fa-circle text-[10px] shrink-0"
                    [ngClass]="isKitInStock(kit.stockType) ? 'text-green-500' : 'text-red-500'"
                    [attr.title]="isKitInStock(kit.stockType) ? 'В наличии' : 'Нет в наличии'"
                  ></i>
                  <span
                    class="font-medium text-sm text-gray-800 whitespace-nowrap"
                    [class.bg-yellow-200]="kitBadgeModalPayload() === kit.id"
                  >{{ kit.brand }} {{ kit.oem }}</span>
                  @if (isProductIdInKitItems(kitBadgeModalPayload(), kit)) {
                    <span class="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 whitespace-nowrap">
                      Входит в состав
                    </span>
                  }
                </div>
                @if (kit.name) {
                  <div class="text-xs text-gray-500 mt-0.5">{{ kit.name }}</div>
                }
                @if (kit.items?.length) {
                  <ul class="mt-2 space-y-1 text-xs text-gray-600">
                    @for (item of kit.items; track item.id) {
                      <li class="flex items-center gap-2">
                        <i
                          class="fas fa-circle text-[8px] shrink-0"
                          [ngClass]="isKitInStock(item.stockType) ? 'text-green-500' : 'text-red-500'"
                          [attr.title]="isKitInStock(item.stockType) ? 'В наличии' : 'Нет в наличии'"
                        ></i>
                        <span
                          class="whitespace-nowrap"
                          [class.bg-yellow-200]="kitBadgeModalPayload() === item.id"
                        >{{ item.brand }} {{ item.oem }}</span>
                        @if (item.name) { <span class="text-gray-400">— {{ item.name }}</span> }
                        <span class="text-gray-400 shrink-0">×{{ item.qty }}</span>
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          </div>
        </p-drawer>

        <!-- Модальное окно: каталоги товара -->
        <p-dialog
          header="Каталоги"
          [visible]="catalogModalVisible()"
          [modal]="true"
          [style]="{ width: '90vw', maxWidth: '1200px' }"
          [contentStyle]="{ overflow: 'auto', maxHeight: '85vh' }"
          [draggable]="false"
          [resizable]="true"
          (visibleChange)="onCatalogModalVisibleChange($event)"
        >
          <div class="catalog-modal-content min-h-[500px]">
            @if (catalogLoading()) {
              <p class="text-gray-500 py-4">Загрузка дерева каталога...</p>
            } @else if (catalogError()) {
              <p class="text-red-600 py-4">{{ catalogError() }}</p>
            } @else {
              <ets-catalog-tree
                [panelSizes]="[20, 25, 55]"
                [catalogLevels]="catalogLevels()"
                [products]="catalogProductsList()"
                [activeId]="catalogActiveCardId()"
                [menuOpenId]="catalogMenuOpenId()"
                [analogueVisible]="false"
                (nodeClick)="onCatalogNodeClick($event)"
                (activeToggle)="catalogActiveCardId.set($event)"
                (menuToggle)="onCatalogMenuToggle($event)"
                (menuClose)="catalogMenuOpenId.set(null)"
              ></ets-catalog-tree>
            }
          </div>
        </p-dialog>

      } @else {
        <p class="text-gray-400 py-8">Ожидание загрузки данных...</p>
      }
    </div>
  `,
})
export class OfferPageComponent implements OnInit {
  readonly store = inject(ProductOfferStore);
  private readonly route = inject(ActivatedRoute);
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogFacade = inject(CatalogFacade);
  private readonly catalogProductsStore = inject(CatalogProductsStore);

  readonly accountName = this.accountStore.clientName;
  readonly basketTitle = this.basketStore.activeBasketTitle;

  /** Модальное окно каталогов */
  readonly catalogModalVisible = signal(false);
  readonly catalogLevels = this.catalogFacade.levels;
  readonly catalogLoading = this.catalogFacade.loading;
  readonly catalogError = this.catalogFacade.error;
  readonly catalogProductsList = this.catalogProductsStore.products;
  readonly catalogActiveCardId = signal<number | null>(null);
  readonly catalogMenuOpenId = signal<number | null>(null);

  /** Индекс выбранного фото для главного отображения. */
  readonly selectedImageIndex = signal(0);

  constructor() {
    effect(() => {
      const images = this.store.images();
      const idx = this.selectedImageIndex();
      if (images.length > 0 && idx >= images.length) {
        this.selectedImageIndex.set(0);
      }
    });
  }

  /** По productId — флаги «Комплект» и «В комплекте». Товар может быть и тем и другим одновременно. Для правой панели — из offersPanelKits. */
  readonly kitBadgeByProductId = computed((): Record<number, KitBadgeFlags> => {
    const map: Record<number, KitBadgeFlags> = {};
    const kits = this.store.offersPanelKits();
    for (const kit of kits) {
      if (!map[kit.id]) map[kit.id] = { isKit: false, isInKit: false };
      map[kit.id].isKit = true;
      for (const item of kit.items ?? []) {
        if (!map[item.id]) map[item.id] = { isKit: false, isInKit: false };
        map[item.id].isInKit = true;
      }
    }
    return map;
  });

  /** productId, для которого открыта модалка комплектов (null — модалка закрыта). */
  readonly kitBadgeModalPayload = signal<number | null>(null);

  /** Заголовок модалки: «Комплект», «Входит в комплект» или «Комплект и входит в комплект». */
  readonly kitBadgeModalTitle = computed(() => {
    const productId = this.kitBadgeModalPayload();
    const flags = productId != null ? this.kitBadgeByProductId()[productId] : null;
    if (!flags) return '';
    if (flags.isKit && flags.isInKit) return 'Комплект и входит в комплект';
    if (flags.isKit) return 'Комплект';
    return 'Входит в комплект';
  });

  /** Комплекты для модалки: где этот товар является комплектом ИЛИ входит в состав (объединение). Из offersPanelKits. */
  readonly filteredKitsForModal = computed((): Kit[] => {
    const productId = this.kitBadgeModalPayload();
    const kits = this.store.offersPanelKits();
    if (productId == null) return [];
    const asKit = kits.filter(k => k.id === productId);
    const asItem = kits.filter(k => k.items?.some(it => it.id === productId) ?? false);
    const seen = new Set<number>();
    const result: Kit[] = [];
    for (const k of [...asKit, ...asItem]) {
      if (!seen.has(k.id)) {
        seen.add(k.id);
        result.push(k);
      }
    }
    return result;
  });

  /** Заголовок панели офферов: «Предложения» или «Предложения из комплекта / альтернативы …». */
  readonly offersPanelTitle = computed(() => {
    const related = this.store.selectedRelatedProduct();
    if (related) return related.label;
    const item = this.store.selectedKitItem();
    if (item) {
      return `Предложения из комплекта ${item.brand ?? ''} ${item.oem ?? ''}`.trim();
    }
    const kit = this.store.selectedKit();
    if (kit) {
      return `Предложения из комплекта ${kit.brand ?? ''} ${kit.oem ?? ''}`.trim();
    }
    return 'Предложения';
  });

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const brand = params['brand'];
        const article = params['article'];

        if (brand && article) {
          const state = history.state as { hitId?: number; productId?: number } | undefined;
          console.log('[NEW] OfferPage — params:', brand, article, '| state:', state);

          this.store.load({
            brand,
            article,
            hitId: state?.hitId,
            productId: state?.productId,
          });
        }
      });
  }

  onSelectKit(kit: Kit): void {
    this.store.selectKit(kit);
  }

  onSelectKitItem(item: KitWithQnt): void {
    this.store.selectKitItem(item);
  }

  /** Признак «в наличии» по stockType (как в панели комплектов). */
  isKitInStock(stockType: StockType | null | undefined): boolean {
    return stockType === StockType.ProductInStock || stockType === StockType.CrossInStock;
  }

  /** true, если productId входит в состав комплекта (и не является самим комплектом). */
  isProductIdInKitItems(productId: number | null, kit: Kit): boolean {
    if (productId == null || productId === kit.id) return false;
    return kit.items?.some(it => it.id === productId) ?? false;
  }

  openKitBadgeModal(payload: { productId: number }): void {
    this.kitBadgeModalPayload.set(payload.productId);
  }

  onKitBadgeModalVisibleChange(visible: boolean): void {
    if (!visible) this.kitBadgeModalPayload.set(null);
  }

  onProductClick(payload: ProductClickPayload): void {
    if (payload.productId != null) {
      const suffix = [payload.brand, payload.oem].filter(Boolean).join(' ').trim() || 'Товар';
      const title = payload.offersPanelTitlePrefix
        ? `${payload.offersPanelTitlePrefix} ${suffix}`.trim()
        : suffix;
      this.store.selectRelatedProduct(payload.productId, title);
    }
  }

  onAddToBasket(event: { offer: OfferCalculated; quantity: number; avia: boolean }): void {
    const { offer, quantity, avia } = event;
    // Базовая цена без авиа; авиа учитывается на уровне корзины по направлениям.
    const price = offer.prices.price;
    void this.basketStore.addItemToBasket({
      offerId: offer.id,
      hitId: offer.hitId ?? 0,
      qty: quantity,
      price,
      avia: avia ?? false,
      offer,
    });
  }

  onRemoveFromBasket(offer: OfferCalculated): void {
    void this.basketStore.removeItemFromBasket(offer.id);
  }

  openCatalogModal(): void {
    const productId = this.store.product()?.id;
    if (productId == null) return;
    this.openCatalogModalForProduct(productId);
  }

  /** Открыть модалку каталогов для указанного productId (из заголовка страницы или из группы в панели офферов). */
  openCatalogModalForProduct(productId: number): void {
    this.catalogFacade.setTreeParams({ productId: String(productId) });
    this.catalogFacade.loadTree({ productId: String(productId), limit: 1000 });
    this.catalogModalVisible.set(true);
  }

  onCatalogModalVisibleChange(visible: boolean): void {
    this.catalogModalVisible.set(visible);
    if (!visible) {
      this.catalogActiveCardId.set(null);
      this.catalogMenuOpenId.set(null);
    }
  }

  onCatalogNodeClick(id: string | number | null): void {
    if (id === null || id === undefined) return;
    const numericId = typeof id === 'string' ? Number(id) : (id as number);
    if (!Number.isFinite(numericId)) return;
    this.catalogProductsStore.loadFor(numericId, { hitId: null, networkOnly: false });
  }

  onCatalogMenuToggle(id: number | string): void {
    const num = typeof id === 'string' ? Number(id) : id;
    this.catalogMenuOpenId.set(this.catalogMenuOpenId() === num ? null : num);
  }
}
