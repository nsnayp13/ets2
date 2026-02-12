import { Component, OnInit, inject, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductOfferStore } from './stores/product-offer.store';
import { AccountStore, BasketStore } from '../..';

/**
 * Offer Page — страница товара с офферами.
 *
 * Роут: /layout/offers/:brand/:article
 *
 * Потоки входа:
 * 1. Прямой URL → productSearch(brand, article) → productOffer
 * 2. Из Header поиска → navigate с state { hitId, productId } → productOffer (без поиска)
 *
 * Реактивность:
 * - Смена account → BasketStore → ProductOfferStore перезапрашивает офферы
 * - Смена URL params → перезапуск load()
 */
@Component({
  selector: 'app-offer-page',
  standalone: true,
  imports: [CommonModule],
  providers: [ProductOfferStore],
  template: `
    <div class="offer-page">
      @if (store.loading()) {
        <p>Загрузка...</p>
      } @else if (store.error()) {
        <div class="offer-page__error">
          <p>{{ store.error() }}</p>
        </div>
      } @else if (store.isReady()) {
        <div class="offer-page__product">
          <h1>{{ store.product()?.brand }} {{ store.product()?.oem }}</h1>
          <p class="offer-page__name">{{ store.product()?.name }}</p>
        </div>

        <div class="offer-page__meta">
          <span>Аккаунт: <strong>{{ accountName() }}</strong></span>
          <span>Корзина: <strong>{{ basketTitle() }}</strong></span>
        </div>

        @if (store.images().length > 0) {
          <div class="offer-page__images">
            @for (img of store.images(); track img.id) {
              <img [src]="img.path" [alt]="store.product()?.name" class="offer-page__img" />
            }
          </div>
        }

        <h2>Предложения ({{ store.offers().length }})</h2>
        <div class="offer-page__offers">
          @for (offer of store.offers(); track offer.id) {
            <div class="offer-card">
              <div class="offer-card__main">
                <span class="offer-card__pricelist">{{ offer.pricelist.shortName }}</span>
                <span class="offer-card__price">{{ offer.prices.price | number:'1.2-2' }} ₽</span>
                @if (offer.prices.specialPrice) {
                  <span class="offer-card__special">{{ offer.prices.specialPrice | number:'1.2-2' }} ₽</span>
                }
              </div>
              <div class="offer-card__info">
                <span>Остаток: {{ offer.rest }}</span>
                <span>Срок: {{ offer.delivery.srok }} дн.</span>
                @if (offer.basketItem) {
                  <span class="offer-card__in-basket">В корзине: {{ offer.basketItem.quantity }} шт.</span>
                }
              </div>
            </div>
          }
        </div>

        @if (store.alternatives()?.length) {
          <h2>Альтернативы ({{ store.alternatives()!.length }})</h2>
          <ul>
            @for (alt of store.alternatives()!; track alt.id) {
              <li>{{ alt.brand }} {{ alt.oem }} — {{ alt.name }}</li>
            }
          </ul>
        }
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

      .offer-page__name {
        color: #666;
        margin-top: 4px;
      }

      .offer-page__meta {
        display: flex;
        gap: 24px;
        margin: 12px 0 20px;
        font-size: 14px;
        color: #555;
      }

      .offer-page__error {
        padding: 16px;
        background: #fce4ec;
        border-radius: 8px;
        color: #c62828;
      }

      .offer-page__images {
        display: flex;
        gap: 8px;
        margin: 16px 0;
      }

      .offer-page__img {
        max-width: 120px;
        max-height: 120px;
        border-radius: 4px;
        border: 1px solid #e0e0e0;
      }

      .offer-page__offers {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 12px 0;
      }

      .offer-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background: #fff;
      }

      .offer-card__main {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .offer-card__pricelist {
        font-size: 13px;
        color: #666;
        min-width: 80px;
      }

      .offer-card__price {
        font-size: 16px;
        font-weight: 600;
      }

      .offer-card__special {
        font-size: 14px;
        color: #e65100;
        font-weight: 500;
      }

      .offer-card__info {
        display: flex;
        gap: 16px;
        font-size: 13px;
        color: #666;
      }

      .offer-card__in-basket {
        color: #1976d2;
        font-weight: 500;
      }
    `,
  ],
})
export class OfferPageComponent implements OnInit {
  readonly store = inject(ProductOfferStore);
  private readonly route = inject(ActivatedRoute);
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly accountName = this.accountStore.clientName;
  readonly basketTitle = this.basketStore.activeBasketTitle;

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const brand = params['brand'];
        const article = params['article'];

        if (brand && article) {
          // history.state содержит данные текущей навигации
          // Из Header: { navigationId, hitId, productId }
          // Прямой URL: { navigationId } (без hitId/productId)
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
}
