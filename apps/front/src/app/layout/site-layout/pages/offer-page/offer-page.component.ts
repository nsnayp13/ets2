import { Component, OnInit, inject, DestroyRef, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Kit, KitWithQnt, OfferCalculated } from '@common/back-gql/graphql';
import { ProductOfferStore } from './stores/product-offer.store';
import { AccountStore, BasketStore } from '../..';
import { OfferOffersPanelComponent } from './offer-offers-panel/offer-offers-panel.component';
import { OfferKitsPanelComponent } from './offer-kits-panel/offer-kits-panel.component';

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
  imports: [CommonModule, OfferOffersPanelComponent, OfferKitsPanelComponent],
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
          <div class="flex gap-6 mt-2 text-sm text-gray-500">
            <span>Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong></span>
            <span>Корзина: <strong class="text-gray-800">{{ basketTitle() }}</strong></span>
          </div>
        </div>

        <!-- Основной layout: слева фото + комплекты, справа offers -->
        <div class="flex gap-6">
          <!-- Левая колонка: фото над комплектами -->
          <div class="w-64 shrink-0 flex flex-col gap-4">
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

          </div>

          <!-- Правая панель: offers + альтернативы -->
          <div class="flex-1 min-w-0 flex flex-col gap-0">
            <app-offer-offers-panel
              [offers]="store.offers()"
              [offersLoading]="store.offersLoading()"
              [headerTitle]="offersPanelTitle()"
              [showBackButton]="!store.isMainProduct()"
              (back)="store.resetToMainProduct()"
              (addToBasket)="onAddToBasket($event)"
              (removeFromBasket)="onRemoveFromBasket($event)"
            />
            @if (store.alternatives().length) {
              <div class="bg-white rounded-2xl p-4 shadow-xl mt-4">
                <h3 class="text-base font-semibold mb-3">Альтернативы ({{ store.alternatives().length }})</h3>
                <div class="flex flex-col gap-1">
                  @for (alt of store.alternatives(); track alt.id) {
                    <div class="text-sm text-gray-700 px-3 py-2 rounded hover:bg-gray-50">
                      <span class="font-medium">{{ alt.brand }} {{ alt.oem }}</span>
                      <span class="text-gray-400 ml-2">{{ alt.name }}</span>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>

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

  readonly accountName = this.accountStore.clientName;
  readonly basketTitle = this.basketStore.activeBasketTitle;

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

  /** Заголовок панели офферов: «Предложения» или «Предложения из комплекта Brand OEM». */
  readonly offersPanelTitle = computed(() => {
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

  onAddToBasket(event: { offer: OfferCalculated; quantity: number; avia: boolean }): void {
    const { offer, quantity, avia } = event;
    const price = avia && offer.delivery?.aviaPrice != null
      ? offer.prices.price + (offer.delivery.aviaPrice as number)
      : offer.prices.price;
    this.store.patchOfferBasketItem(offer.id, { quantity, price });
    this.basketStore
      .addItemToBasket({
        offerId: offer.id,
        hitId: offer.hitId ?? 0,
        qty: quantity,
        price,
        avia: avia ?? false,
        offer,
      })
      .then((success) => {
        if (!success) {
          this.store.patchOfferBasketItem(offer.id, null);
        }
      })
      .catch(() => {
        this.store.patchOfferBasketItem(offer.id, null);
      });
  }

  onRemoveFromBasket(offer: OfferCalculated): void {
    const previous = offer.basketItem
      ? { quantity: offer.basketItem.quantity, price: offer.basketItem.price ?? offer.prices.price }
      : null;
    this.store.patchOfferBasketItem(offer.id, null);
    this.basketStore
      .removeItemFromBasket(offer.id)
      .then((success) => {
        if (!success && previous) {
          this.store.patchOfferBasketItem(offer.id, previous);
        }
      })
      .catch(() => {
        if (previous) {
          this.store.patchOfferBasketItem(offer.id, previous);
        }
      });
  }
}
