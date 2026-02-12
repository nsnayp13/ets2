import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthStore } from '../../../stores';
import { AccountStore, BasketStore } from '../../stores';

/**
 * Header — компонент шапки публичной зоны.
 *
 * Отображает:
 * - текущий аккаунт (clientName из AccountDetail)
 * - кнопку смены аккаунта / возврата под себя
 * - информацию о корзине
 * - кнопку logout
 *
 * Header НЕ управляет basketId напрямую.
 * Header НЕ изменяет localStorage.
 * Смена account инициируется через AccountStore.switchAccount().
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="app-header">
      <div class="app-header__brand">
        <a routerLink="/">Приложение</a>
      </div>

      <div class="app-header__account" *ngIf="isAuthenticated()">
        <span class="app-header__account-label">Аккаунт:</span>

        @if (accountLoading()) {
          <span class="app-header__account-loading">Загрузка...</span>
        } @else if (accountDetail()) {
          <span class="app-header__account-name">
            {{ clientName() }}
            @if (isOwnAccount()) {
              (мой)
            }
          </span>
        }
      </div>

      <!-- Кнопки смены аккаунта -->
      <div class="app-header__switch" *ngIf="isAuthenticated() && !accountLoading()">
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

      <div class="app-header__basket" *ngIf="isAuthenticated() && hasActiveBasket()">
        <span class="app-header__basket-icon">🛒</span>
        <span class="app-header__basket-count">{{ totalItems() }}</span>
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
        height: 56px;
      }

      .app-header__brand a {
        font-weight: 600;
        font-size: 18px;
        text-decoration: none;
        color: #1a1a1a;
      }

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

      .app-header__basket {
        display: flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
      }

      .app-header__basket-count {
        font-size: 14px;
        font-weight: 500;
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
      }

      .app-header__btn:hover {
        background: #f5f5f5;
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

      .app-header__btn--logout {
        /* default styling */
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

  // ── Auth selectors ─────────────────────────────────────
  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly userName = computed(() => this.accountStore.accountDetail()?.email ?? '');

  // ── Account selectors ──────────────────────────────────
  readonly accountDetail = this.accountStore.accountDetail;
  readonly clientName = this.accountStore.clientName;
  readonly isOwnAccount = this.accountStore.isOwnAccount;
  readonly accountLoading = this.accountStore.loading;

  /** defaultAccountId из профиля (свой аккаунт). */
  private readonly defaultAccountId = this.authStore.defaultAccountId;

  // ── Basket selectors ───────────────────────────────────
  readonly hasActiveBasket = this.basketStore.hasActiveBasket;
  readonly totalItems = this.basketStore.totalItems;

  // ── Handlers ───────────────────────────────────────────

  /**
   * Смена account на клиента 12100.
   * AccountStore загрузит AccountDetail → BasketStore перезагрузится автоматически.
   */
  onSwitchToClient(): void {
    console.log('[NEW] Header — switching to account 12100');
    this.accountStore.switchAccount(12100);
  }

  /**
   * Возврат под собой — восстанавливает accountId из profile (defaultAccountId).
   */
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
}
