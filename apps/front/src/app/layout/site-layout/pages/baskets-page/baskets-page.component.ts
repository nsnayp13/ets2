import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { AccountStore, BasketStore } from '../..';

/**
 * Baskets Page — список корзин + содержимое активной корзины.
 */
@Component({
  selector: 'app-baskets-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-5xl mx-auto">
      <h1 class="text-2xl font-semibold mb-4">Корзины</h1>

      @if (loading()) {
        <p class="text-gray-500">Загрузка корзин...</p>
      } @else if (baskets().length === 0) {
        <p class="text-gray-500">Нет корзин для текущего аккаунта.</p>
      } @else {
        <p class="text-sm text-gray-500 mb-4">
          Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong>
        </p>

        <!-- Список корзин -->
        <div class="flex flex-col gap-2 mb-8">
          @for (basket of baskets(); track basket.id) {
            <div
              class="flex items-center justify-between px-4 py-3 rounded-lg border bg-white transition-colors"
              [class.border-blue-500]="basket.id === activeBasketId()"
              [class.bg-blue-50]="basket.id === activeBasketId()"
              [class.border-gray-200]="basket.id !== activeBasketId()"
            >
              <div class="flex flex-col gap-0.5">
                <span class="text-[15px] font-medium">{{ basket.title ?? 'Без названия' }}</span>
                <span class="text-xs text-gray-500">
                  {{ basket.offers?.length ?? 0 }} позиций · {{ basket.sum ?? 0 | number:'1.2-2' }} ₽
                </span>
              </div>
              <div>
                @if (basket.id === activeBasketId()) {
                  <span class="text-sm text-blue-600 font-medium">Активная</span>
                } @else {
                  <button
                    class="px-3 py-1.5 text-sm border border-blue-500 text-blue-600 rounded hover:bg-blue-50 transition-colors cursor-pointer"
                    (click)="onMakeActive(basket)"
                  >
                    Сделать активной
                  </button>
                }
              </div>
            </div>
          }
        </div>

        <!-- Содержимое активной корзины -->
        @if (activeBasket()) {
          <h2 class="text-xl font-semibold mb-3">
            Содержимое: {{ activeBasket()!.title }}
            <span class="text-base font-normal text-gray-500">({{ activeOffers().length }} позиций)</span>
          </h2>

          @if (activeOffers().length === 0) {
            <p class="text-gray-500">Корзина пуста.</p>
          } @else {
            <!-- Шапка таблицы -->
            <div class="grid grid-cols-[1fr_100px_80px_80px_100px_80px] gap-2 px-4 py-2 bg-gray-100 rounded-t-lg text-xs font-medium text-gray-600 uppercase tracking-wide">
              <span>Товар</span>
              <span>Прайс</span>
              <span class="text-right">Цена</span>
              <span class="text-right">Кол-во</span>
              <span class="text-right">Сумма</span>
              <span class="text-right">Срок</span>
            </div>

            <!-- Строки -->
            @for (offer of activeOffers(); track offer.id) {
              <div class="grid grid-cols-[1fr_100px_80px_80px_100px_80px] gap-2 px-4 py-3 border-b border-gray-100 text-sm items-center">
                <div class="flex flex-col gap-0.5 min-w-0">
                  <span class="font-medium truncate">{{ offer.brand }} {{ offer.oem }}</span>
                  <span class="text-xs text-gray-500 truncate">{{ offer.name }}</span>
                </div>
                <span class="text-xs text-gray-600 truncate">{{ offer.pricelist.shortName }}</span>
                <span class="text-right font-medium">{{ offer.prices.price | number:'1.2-2' }}</span>
                <span class="text-right">
                  @if (offer.basketItem) {
                    {{ offer.basketItem.quantity }}
                  } @else {
                    —
                  }
                </span>
                <span class="text-right font-medium">
                  @if (offer.basketItem?.sum; as sum) {
                    {{ sum | number:'1.2-2' }}
                  } @else {
                    —
                  }
                </span>
                <span class="text-right text-xs text-gray-500">{{ offer.delivery.srok }} дн.</span>
              </div>
            }

            <!-- Итого -->
            <div class="flex justify-end px-4 py-3 bg-gray-50 rounded-b-lg">
              <span class="text-sm font-semibold">
                Итого: {{ activeBasket()!.sum ?? 0 | number:'1.2-2' }} ₽
              </span>
            </div>
          }
        }
      }
    </div>
  `,
})
export class BasketsPageComponent {
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);

  readonly loading = this.basketStore.loading;
  readonly baskets = this.basketStore.baskets;
  readonly activeBasketId = this.basketStore.activeBasketId;
  readonly activeBasketTitle = this.basketStore.activeBasketTitle;
  readonly activeBasket = this.basketStore.activeBasket;
  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

  readonly activeOffers = computed(() => this.activeBasket()?.offers ?? []);

  onMakeActive(basket: BasketModel): void {
    console.log('[NEW] BasketsPage — making active:', basket.id, basket.title);
    this.basketStore.selectBasket(basket);
  }
}
