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
    <div class="max-w-7xl mx-auto">
      <div class="mb-4">
        <h1 class="text-2xl font-semibold">Корзины</h1>
        <p class="text-sm text-gray-500 mt-1">Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong></p>
      </div>

      @if (loading()) {
        <p class="text-gray-500 py-8">Загрузка корзин...</p>
      } @else if (baskets().length === 0) {
        <p class="text-gray-500 py-8">Нет корзин для текущего аккаунта.</p>
      } @else {
        <!-- Layout: список корзин слева, содержимое справа -->
        <div class="flex gap-6">
          <!-- Левая панель: выбор корзины -->
          <div class="w-64 shrink-0">
            <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Корзины</h3>
            <div class="flex flex-col gap-1">
              @for (basket of baskets(); track basket.id) {
                <button
                  class="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
                  [class.bg-blue-50]="basket.id === activeBasketId()"
                  [class.text-blue-700]="basket.id === activeBasketId()"
                  [class.font-medium]="basket.id === activeBasketId()"
                  [class.hover:bg-gray-50]="basket.id !== activeBasketId()"
                  (click)="onMakeActive(basket)"
                >
                  <div class="truncate">{{ basket.title ?? 'Без названия' }}</div>
                  <div class="text-xs text-gray-500 mt-0.5">
                    {{ basket.offers.length }} позиций · {{ basket.sum ?? 0 | number:'1.2-2' }} ₽
                  </div>
                </button>
              }
            </div>
          </div>

          <!-- Правая панель: содержимое активной корзины -->
          <div class="flex-1 min-w-0 flex flex-col gap-0">
            <div class="flex-1 min-w-0 bg-white rounded-2xl p-4 shadow-xl min-h-[400px]">
              @if (activeBasket()) {
                <div class="flex flex-col mb-3">
                  <span class="text-lg font-semibold">{{ activeBasket()!.title ?? 'Без названия' }}</span>
                  <span class="text-sm text-gray-400">
                    {{ activeOffers().length }} позиций
                  </span>
                </div>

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
                  <div class="flex justify-end px-4 py-3 bg-gray-50 rounded-b-lg mt-1">
                    <span class="text-sm font-semibold">
                      Итого: {{ activeBasket()!.sum ?? 0 | number:'1.2-2' }} ₽
                    </span>
                  </div>
                }
              } @else {
                <p class="text-gray-500">Выберите корзину слева.</p>
              }
            </div>
          </div>
        </div>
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
