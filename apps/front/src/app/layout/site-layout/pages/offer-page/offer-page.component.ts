import { Component, OnInit, inject, DestroyRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Kit, KitWithQnt } from '@common/back-gql/graphql';
import { ProductOfferStore } from './stores/product-offer.store';
import { AccountStore, BasketStore } from '../..';
import { OfferOffersPanelComponent } from './offer-offers-panel/offer-offers-panel.component';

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
  imports: [CommonModule, OfferOffersPanelComponent],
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

        <!-- Фото -->
        @if (store.images().length > 0) {
          <div class="flex gap-2 mb-6">
            @for (img of store.images(); track img.id) {
              <img
                [src]="'https://api.etsgroup.ru/productImages'+img.path"
                [alt]="store.product()?.name"
                class="max-w-[120px] max-h-[120px] rounded border border-gray-200 object-cover"
              />
            }
          </div>
        }

        <!-- Основной layout: kits слева, offers справа -->
        <div class="flex gap-6">

          <!-- Левая панель: kits -->
          @if (store.kits().length > 0) {
            <div class="w-64 shrink-0">
              <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Комплекты</h3>

              <!-- Кнопка «Основной товар» -->
              <button
                class="w-full text-left px-3 py-2.5 rounded-lg text-sm mb-1 transition-colors cursor-pointer"
                [class.bg-blue-50]="store.isMainProduct()"
                [class.text-blue-700]="store.isMainProduct()"
                [class.font-medium]="store.isMainProduct()"
                [class.hover:bg-gray-50]="!store.isMainProduct()"
                (click)="store.resetToMainProduct()"
              >
                {{ store.product()?.brand }} {{ store.product()?.oem }}
                <span class="text-xs text-gray-400 ml-1">(основной)</span>
              </button>

              <!-- Kit list -->
              @for (kit of store.kits(); track kit.id) {
                <div class="mb-2">
                  <!-- Kit header -->
                  <button
                    class="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                    [class.bg-blue-50]="store.selectedKit()?.id === kit.id && !store.selectedKitItem()"
                    [class.text-blue-700]="store.selectedKit()?.id === kit.id && !store.selectedKitItem()"
                    [class.font-medium]="store.selectedKit()?.id === kit.id && !store.selectedKitItem()"
                    [class.hover:bg-gray-50]="!(store.selectedKit()?.id === kit.id && !store.selectedKitItem())"
                    (click)="onSelectKit(kit)"
                  >
                    <div class="truncate">{{ kit.brand }} {{ kit.oem }}</div>
                    @if (kit.name) {
                      <div class="text-xs text-gray-400 truncate mt-0.5">{{ kit.name }}</div>
                    }
                  </button>

                  <!-- Kit items (содержимое комплекта) -->
                  @if (kit.items?.length) {
                    <div class="ml-3 mt-1 border-l-2 border-gray-200 pl-2">
                      @for (item of kit.items; track item.id) {
                        <button
                          class="w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer"
                          [class.bg-blue-50]="store.selectedKitItem()?.id === item.id"
                          [class.text-blue-700]="store.selectedKitItem()?.id === item.id"
                          [class.font-medium]="store.selectedKitItem()?.id === item.id"
                          [class.hover:bg-gray-50]="store.selectedKitItem()?.id !== item.id"
                          (click)="onSelectKitItem(item)"
                        >
                          <div class="truncate">{{ item.brand }} {{ item.oem }}</div>
                          <div class="flex items-center gap-2 mt-0.5">
                            @if (item.name) {
                              <span class="text-gray-400 truncate">{{ item.name }}</span>
                            }
                            <span class="text-gray-300 shrink-0">×{{ item.qty }}</span>
                          </div>
                        </button>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- Правая панель: offers + альтернативы -->
          <div class="flex-1 min-w-0 flex flex-col gap-0">
            <app-offer-offers-panel
              [offers]="store.offers()"
              [offersLoading]="store.offersLoading()"
              [headerTitle]="offersPanelTitle()"
              [showBackButton]="!store.isMainProduct()"
              (back)="store.resetToMainProduct()"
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
}
