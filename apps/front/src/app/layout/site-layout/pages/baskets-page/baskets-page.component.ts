import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { AccountStore, BasketStore } from '../..';

/**
 * Baskets Page — список корзин текущего аккаунта.
 *
 * - Требует валидный Auth
 * - Контент зависит от выбранного account
 * - Показывает все корзины с кнопкой «Сделать активной»
 */
@Component({
  selector: 'app-baskets-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="baskets-page">
      <h1>Корзины</h1>

      @if (loading()) {
        <p>Загрузка корзин...</p>
      } @else if (baskets().length === 0) {
        <p>Нет корзин для текущего аккаунта.</p>
      } @else {
        <p>Аккаунт: <strong>{{ accountName() }}</strong></p>
        <p>Активная корзина: <strong>{{ activeBasketTitle() }}</strong></p>

        <ul class="baskets-list">
          @for (basket of baskets(); track basket.id) {
            <li class="baskets-list__item" [class.baskets-list__item--active]="basket.id === activeBasketId()">
              <div class="baskets-list__info">
                <span class="baskets-list__title">{{ basket.title ?? 'Без названия' }}</span>
                <span class="baskets-list__meta">
                  ID: {{ basket.id }} | Сумма: {{ basket.sum ?? 0 | number:'1.2-2' }}
                </span>
              </div>
              <div class="baskets-list__actions">
                @if (basket.id === activeBasketId()) {
                  <span class="baskets-list__badge">Активная</span>
                } @else {
                  <button class="baskets-list__btn" (click)="onMakeActive(basket)">
                    Сделать активной
                  </button>
                }
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [
    `
      .baskets-page {
        max-width: 960px;
        margin: 0 auto;
      }

      .baskets-list {
        list-style: none;
        padding: 0;
        margin: 16px 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .baskets-list__item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background: #fff;
      }

      .baskets-list__item--active {
        border-color: #1976d2;
        background: #e3f2fd;
      }

      .baskets-list__info {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .baskets-list__title {
        font-size: 15px;
        font-weight: 500;
      }

      .baskets-list__meta {
        font-size: 13px;
        color: #666;
      }

      .baskets-list__badge {
        font-size: 13px;
        color: #1976d2;
        font-weight: 500;
      }

      .baskets-list__btn {
        padding: 6px 14px;
        border: 1px solid #1976d2;
        border-radius: 4px;
        background: transparent;
        color: #1976d2;
        cursor: pointer;
        font-size: 13px;
      }

      .baskets-list__btn:hover {
        background: #e3f2fd;
      }
    `,
  ],
})
export class BasketsPageComponent {
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);

  readonly loading = this.basketStore.loading;
  readonly baskets = this.basketStore.baskets;
  readonly activeBasketId = this.basketStore.activeBasketId;
  readonly activeBasketTitle = this.basketStore.activeBasketTitle;
  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

  onMakeActive(basket: BasketModel): void {
    console.log('[NEW] BasketsPage — making active:', basket.id, basket.title);
    this.basketStore.selectBasket(basket);
  }
}
