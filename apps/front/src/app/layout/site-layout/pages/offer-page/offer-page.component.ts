import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccountStore, BasketStore } from '../..';

/**
 * Offer Page (публичная, защищённая).
 *
 * - Требует валидный Auth
 * - Контент зависит от выбранного account
 * - Контент зависит от активной корзины
 * - Использует Header (через SiteLayout)
 *
 * OfferPage рендерит контент только при готовности корзины.
 */
@Component({
  selector: 'app-offer-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="offer-page">
      <h1>Offer Page</h1>

      @if (basketStore.loading()) {
        <p>Загрузка корзины...</p>
      } @else if (basketStore.isReady()) {
        <p>Аккаунт: <strong>{{ accountName() }}</strong></p>
        <p>Корзина: <strong>{{ basketName() }}</strong></p>
        <p>Товаров: {{ basketStore.totalItems() }}</p>
        <!-- Здесь OfferStore загружает данные, зависящие от activeBasket -->
      } @else {
        <p>Ожидание загрузки данных...</p>
      }
    </div>
  `,
  styles: [
    `
      .offer-page {
        max-width: 960px;
        margin: 0 auto;
      }
    `,
  ],
})
export class OfferPageComponent {
  protected readonly accountStore = inject(AccountStore);
  protected readonly basketStore = inject(BasketStore);

  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');
  readonly basketName = computed(() => this.basketStore.activeBasketTitle() ?? '—');
}
