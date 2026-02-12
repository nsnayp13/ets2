import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { BasketModel, ProductSearch } from '@common/back-gql/graphql';
import { AuthStore } from '../../../stores';
import { AccountStore, BasketStore } from '../../stores';
import { GET_PRODUCT_SEARCH } from '../../graphql';

/**
 * Header — компонент шапки публичной зоны.
 *
 * Содержит:
 * - поиск товаров (productSearch) с навигацией на OfferPage
 * - текущий аккаунт + смена (для MANAGER)
 * - корзина
 * - logout
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <header class="app-header">
      <div class="app-header__brand">
        <a routerLink="/">Приложение</a>
      </div>

      <!-- Поиск товаров -->
      <div class="app-header__search" *ngIf="isAuthenticated()">
        <input
          class="app-header__search-input"
          type="text"
          placeholder="Поиск товара..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          (keydown.enter)="onSearch()"
        />
        <button class="app-header__btn app-header__btn--search" (click)="onSearch()" [disabled]="searchLoading()">
          {{ searchLoading() ? '...' : 'Найти' }}
        </button>

        <!-- Результаты поиска (dropdown) -->
        @if (searchResults().length > 0) {
          <div class="app-header__search-dropdown">
            @for (item of searchResults(); track item.hitId) {
              <div class="app-header__search-item" (click)="onSelectProduct(item)">
                <span class="app-header__search-brand">{{ item.brand }}</span>
                <span class="app-header__search-oem">{{ item.oem }}</span>
                <span class="app-header__search-name">{{ item.name }}</span>
              </div>
            }
          </div>
        }
      </div>

      <div class="app-header__account" *ngIf="isAuthenticated()">
        <span class="app-header__account-label">Аккаунт:</span>
        @if (accountLoading()) {
          <span class="app-header__account-loading">Загрузка...</span>
        } @else if (accountDetail()) {
          <span class="app-header__account-name">
            {{ clientName() }}
            @if (isOwnAccount()) { (мой) }
          </span>
        }
      </div>

      <!-- Смена аккаунта (только MANAGER) -->
      <div class="app-header__switch" *ngIf="isAuthenticated() && isManager() && !accountLoading()">
        @if (isOwnAccount()) {
          <button class="app-header__btn app-header__btn--switch" (click)="onSwitchToClient()">
            Войти под 12100
          </button>
        } @else {
          <button class="app-header__btn app-header__btn--back" (click)="onSwitchToOwn()">
            Войти под собой
          </button>
        }
      </div>

      <!-- Корзина: двойная кнопка -->
      <div class="basket-split" *ngIf="isAuthenticated() && hasActiveBasket()">
        <a class="basket-split__main" routerLink="/layout/baskets">
          <span class="basket-split__icon">🛒</span>
          <span class="basket-split__title">{{ activeBasketTitle() }}</span>
          <span class="basket-split__count">({{ totalItems() }})</span>
        </a>
        <button class="basket-split__arrow" (click)="toggleBasketDropdown()">
          <span class="basket-split__caret">{{ basketDropdownOpen() ? '▲' : '▼' }}</span>
        </button> 

        @if (basketDropdownOpen()) {
          <div class="basket-split__dropdown">
            @for (basket of baskets(); track basket.id) {
              <div
                class="basket-split__item"
                [class.basket-split__item--active]="basket.id === activeBasketId()"
                (click)="onSelectBasket(basket)"
              >
                <span class="basket-split__item-title">{{ basket.title }}</span>
                <span class="basket-split__item-meta">{{ basket.offers?.length ?? 0 }} шт. · {{ basket.sum | number:'1.0-0' }} ₽</span>
                @if (basket.id === activeBasketId()) {
                  <span class="basket-split__item-check">✓</span>
                }
              </div>
            }
          </div>
        }
      </div>

      <div class="app-header__actions">
        @if (isAuthenticated()) {
          <span class="app-header__user">{{ userName() }}</span>
          <button class="app-header__btn app-header__btn--logout" (click)="onLogout()">Выйти</button>
        } @else {
          <a routerLink="/auth/sign-in" class="app-header__login">Войти</a>
        }
      </div>
    </header>
  `,
  styles: [
    `
      .app-header {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 12px 24px;
        background: #fff;
        border-bottom: 1px solid #e0e0e0;
        min-height: 56px;
      }

      .app-header__brand a {
        font-weight: 600;
        font-size: 18px;
        text-decoration: none;
        color: #1a1a1a;
        white-space: nowrap;
      }

      /* ── Search ──────────────────────────── */
      .app-header__search {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1;
        max-width: 400px;
      }

      .app-header__search-input {
        flex: 1;
        padding: 6px 10px;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 14px;
      }

      .app-header__search-dropdown {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        margin-top: 4px;
        background: #fff;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        z-index: 100;
        max-height: 320px;
        overflow-y: auto;
      }

      .app-header__search-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        cursor: pointer;
        font-size: 13px;
        border-bottom: 1px solid #f5f5f5;
      }

      .app-header__search-item:last-child {
        border-bottom: none;
      }

      .app-header__search-item:hover {
        background: #f5f5f5;
      }

      .app-header__search-brand {
        font-weight: 600;
        color: #1a1a1a;
        min-width: 60px;
      }

      .app-header__search-oem {
        color: #1976d2;
        min-width: 80px;
      }

      .app-header__search-name {
        color: #666;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* ── Account / Basket / Actions ──────── */
      .app-header__account {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .app-header__account-label {
        font-size: 13px;
        color: #666;
      }

      .app-header__account-name {
        font-size: 14px;
        font-weight: 500;
      }

      .app-header__switch {
        display: flex;
        align-items: center;
      }

      /* ── Basket split button ─────────────── */
      .basket-split {
        position: relative;
        display: flex;
        align-items: stretch;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        overflow: visible;
        background: #fff;
      }

      .basket-split__main {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        text-decoration: none;
        color: inherit;
        cursor: pointer;
        font-size: 13px;
        white-space: nowrap;
        border-right: 1px solid #e0e0e0;
      }

      .basket-split__main:hover {
        background: #f5f5f5;
      }

      .basket-split__icon {
        font-size: 16px;
      }

      .basket-split__title {
        font-weight: 500;
        max-width: 120px;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .basket-split__count {
        color: #666;
        font-size: 12px;
      }

      .basket-split__arrow {
        display: flex;
        align-items: center;
        padding: 6px 8px;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 10px;
        color: #666;
      }

      .basket-split__arrow:hover {
        background: #f5f5f5;
      }

      .basket-split__caret {
        line-height: 1;
      }

      .basket-split__dropdown {
        position: absolute;
        top: 100%;
        right: 0;
        margin-top: 4px;
        min-width: 260px;
        background: #fff;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        z-index: 100;
        max-height: 300px;
        overflow-y: auto;
      }

      .basket-split__item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        cursor: pointer;
        font-size: 13px;
        border-bottom: 1px solid #f5f5f5;
      }

      .basket-split__item:last-child {
        border-bottom: none;
      }

      .basket-split__item:hover {
        background: #f5f5f5;
      }

      .basket-split__item--active {
        background: #e3f2fd;
      }

      .basket-split__item--active:hover {
        background: #bbdefb;
      }

      .basket-split__item-title {
        font-weight: 500;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .basket-split__item-meta {
        color: #666;
        font-size: 12px;
        white-space: nowrap;
      }

      .basket-split__item-check {
        color: #1976d2;
        font-weight: 600;
      }

      .app-header__actions {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-left: auto;
      }

      .app-header__user {
        font-size: 14px;
        color: #333;
      }

      .app-header__btn {
        padding: 6px 12px;
        border: 1px solid #ccc;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        font-size: 13px;
        white-space: nowrap;
      }

      .app-header__btn:hover {
        background: #f5f5f5;
      }

      .app-header__btn--search {
        border-color: #1976d2;
        color: #1976d2;
      }

      .app-header__btn--switch {
        border-color: #1976d2;
        color: #1976d2;
      }

      .app-header__btn--switch:hover {
        background: #e3f2fd;
      }

      .app-header__btn--back {
        border-color: #7b1fa2;
        color: #7b1fa2;
      }

      .app-header__btn--back:hover {
        background: #f3e5f5;
      }

      .app-header__login {
        text-decoration: none;
        color: #1976d2;
        font-size: 14px;
      }
    `,
  ],
})
export class HeaderComponent {
  private readonly authStore = inject(AuthStore);
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);
  private readonly router = inject(Router);
  private readonly apollo = inject(Apollo);

  // ── Auth selectors ─────────────────────────────────────
  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly isManager = computed(() => this.authStore.role() === 'MANAGER');
  readonly userName = computed(() => this.accountStore.accountDetail()?.email ?? '');

  // ── Account selectors ──────────────────────────────────
  readonly accountDetail = this.accountStore.accountDetail;
  readonly clientName = this.accountStore.clientName;
  readonly isOwnAccount = this.accountStore.isOwnAccount;
  readonly accountLoading = this.accountStore.loading;
  private readonly defaultAccountId = this.authStore.defaultAccountId;

  // ── Basket selectors ───────────────────────────────────
  readonly hasActiveBasket = this.basketStore.hasActiveBasket;
  readonly activeBasketTitle = this.basketStore.activeBasketTitle;
  readonly activeBasketId = this.basketStore.activeBasketId;
  readonly totalItems = this.basketStore.totalItems;
  readonly baskets = this.basketStore.baskets;
  readonly basketDropdownOpen = signal(false);

  // ── Search state ───────────────────────────────────────
  readonly searchQuery = signal('');
  readonly searchResults = signal<ProductSearch[]>([]);
  readonly searchLoading = signal(false);

  // ── Search handlers ────────────────────────────────────

  /**
   * Запуск productSearch по введённому запросу.
   */
  async onSearch(): Promise<void> {
    const query = this.searchQuery().trim();
    if (!query) return;

    this.searchLoading.set(true);
    this.searchResults.set([]);

    try {
      console.log('[NEW] Header search —', query);
      const results = await this.fetchProductSearch(query);
      this.searchResults.set(results);
      console.log('[NEW] Header search — found', results.length, 'results');
    } catch (err) {
      console.error('[NEW] Header search — error:', err);
    } finally {
      this.searchLoading.set(false);
    }
  }

  /**
   * Клик по результату поиска → навигация на OfferPage.
   * Передаём hitId и productId через router state, чтобы OfferPage не делал повторный productSearch.
   */
  onSelectProduct(item: ProductSearch): void {
    console.log('[NEW] Header — navigating to offer:', item.brand, item.oem, '| hitId:', item.hitId, '| productId:', item.id);

    this.searchResults.set([]); 
    this.searchQuery.set('');

    this.router.navigate(
      ['/layout/offers', item.brand, item.oem],
      { state: { hitId: item.hitId, productId: item.id } },
      
    );
  }

  // ── Basket handlers ────────────────────────────────────

  toggleBasketDropdown(): void {
    this.basketDropdownOpen.update((v) => !v);
  }

  onSelectBasket(basket: BasketModel): void {
    this.basketStore.selectBasket(basket);
    this.basketDropdownOpen.set(false);
  }

  // ── Account handlers ───────────────────────────────────

  onSwitchToClient(): void {
    console.log('[NEW] Header — switching to account 12100');
    this.accountStore.switchAccount(12100);
  }

  onSwitchToOwn(): void {
    const ownId = this.defaultAccountId();
    if (ownId !== null) {
      console.log('[NEW] Header — switching back to own account:', ownId);
      this.accountStore.switchAccount(ownId);
    }
  }

  onLogout(): void {
    this.authStore.logout();
  }

  // ── Private ────────────────────────────────────────────

  private async fetchProductSearch(query: string): Promise<ProductSearch[]> {
    const result$ = this.apollo
      .watchQuery<{ productSearch: ProductSearch[] }>({
        query: GET_PRODUCT_SEARCH,
        variables: { query },
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => result.data?.productSearch ?? []),
      );

    return firstValueFrom(result$);
  }
}
