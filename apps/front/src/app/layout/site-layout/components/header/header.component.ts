import { Component, computed, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductSearch } from '@common/back-gql/graphql';
import { AuthStore } from '../../../stores';
import { AccountStore, BasketStore } from '../../stores';
import { BasketDropdownComponent } from '../basket-dropdown/basket-dropdown.component';
import { HeaderSearchHistoryComponent } from '../header-search-history/header-search-history.component';
import { HeaderUserMenuComponent } from '../header-user-menu/header-user-menu.component';
import { GET_PRODUCT_SEARCH } from '../../graphql';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Popover } from 'primeng/popover';

/**
 * Header — компонент шапки публичной зоны.
 *
 * Содержит:
 * - поиск товаров (productSearch) с навигацией на OfferPage
 * - корзина
 * - кнопка пользователя (почта) → popover с меню (поиск аккаунта, выход)
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    BasketDropdownComponent,
    HeaderSearchHistoryComponent,
    HeaderUserMenuComponent,
    ButtonModule,
    InputTextModule,
    Popover,
  ],
  template: `
    <header
      class="fixed top-0 left-0 right-0 z-10 flex items-center px-4 py-3 md:px-6 bg-white border-b border-gray-200 min-h-14"
    >
      <div class="max-w-7xl mx-auto flex flex-row w-full items-center gap-2 md:gap-4">
        <!-- Логотип -->
        <div class="font-semibold text-lg shrink-0">
          <a routerLink="/layout/main" class="no-underline text-gray-900 whitespace-nowrap">
            <img src="https://siteapi.etsgroup.ru/logo.png" alt="Logo" class="h-10 md:h-12" />
          </a>
        </div>

        <!-- Поиск: занимает всё пространство между лого и кнопками (на всех устройствах) -->
        @if (isAuthenticated()) {
          <div class="relative flex items-center gap-1.5 flex-1 min-w-0">
            <div class="relative flex-1 flex items-center min-w-0">
              <input
                pInputText
                type="text"
                placeholder="Поиск товара..."
                class="flex-1 w-full min-w-0 pr-11"
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
                (keydown.enter)="onSearch()"
              />
              <div class="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-auto">
                <app-header-search-history />
              </div>
            </div>
            <button
              pButton
              type="button"
              label="Найти"
              class="p-button-primary shrink-0 max-md:!hidden"
              [loading]="searchLoading()"
              [disabled]="searchLoading()"
              (click)="onSearch()"
            ></button>

            @if (searchResults().length > 0) {
              <div
                class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-100 max-h-80 overflow-y-auto"
              >
                @for (item of searchResults(); track item.hitId) {
                  <div
                    class="flex items-center gap-2 px-3 py-2.5 cursor-pointer text-sm border-b border-gray-100 last:border-b-0 hover:bg-gray-100"
                    (click)="onSelectProduct(item)"
                  >
                    <span class="font-semibold text-gray-900 min-w-[60px]">{{
                      item.brand
                    }}</span>
                    <span class="text-blue-600 min-w-[80px]">{{ item.oem }}</span>
                    <span class="text-gray-500 truncate">{{ item.name }}</span>
                  </div>
                }
              </div>
            }
          </div>
        }

        <!-- Корзина + пользователь -->
        <div class="flex flex-row items-center gap-2 shrink-0">
          <app-basket-dropdown *ngIf="isAuthenticated() && hasActiveBasket()" />

          <div class="flex items-center gap-2">
            @if (isAuthenticated()) {
              <!-- Мобильная: круглая иконка пользователя -->
              <button
                pButton
                type="button"
                class="p-button-outlined p-button-rounded w-10! h-10! p-0! md:hidden!"
                icon="pi pi-user"
                (click)="toggleUserPopover($event)"
              ></button>
              <!-- Десктоп: кнопка с email (скрыта на мобильной) -->
              <button
                #userPopoverTrigger
                pButton
                type="button"
                [label]="userName()"
                class="text-sm! truncate max-w-[120px] md:max-w-none max-md:!hidden md:!inline-flex"
                (click)="toggleUserPopover($event)"
              ></button>
              <p-popover
                #userPopover
                [appendTo]="'body'"
                styleClass="user-popover !w-screen md:!w-auto md:!min-w-[720px] bg-white rounded-lg shadow-lg border border-gray-200 p-4"
              >
                <app-header-user-menu (closePopover)="userPopover.hide()" />
              </p-popover>
            } @else {
              <a
                pButton
                routerLink="/auth/sign-in"
                label="Войти"
                class="p-button-text p-button-sm"
              ></a>
            }
          </div>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  private readonly authStore = inject(AuthStore);
  private readonly accountStore = inject(AccountStore);
  private readonly basketStore = inject(BasketStore);
  private readonly router = inject(Router);
  private readonly apollo = inject(Apollo);

  // ── Auth selectors ─────────────────────────────────────
  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly userName = computed(() => this.accountStore.accountDetail()?.email ?? '');

  // ── Basket selectors ───────────────────────────────────
  readonly hasActiveBasket = this.basketStore.hasActiveBasket;

  @ViewChild('userPopover', { static: false }) userPopover!: Popover;
  @ViewChild('userPopoverTrigger', { static: false }) userPopoverTrigger!: ElementRef<HTMLButtonElement>;

  toggleUserPopover(event: Event): void {
    if (!this.userPopover) return;
    this.userPopover.target = (event?.currentTarget as HTMLElement) ?? this.userPopoverTrigger?.nativeElement;
    this.userPopover.toggle(event);
  }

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

      if (results.length === 1) {
        this.navigateToOffer(results[0]);
      }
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
    this.navigateToOffer(item);
  }

  /**
   * Навигация на страницу оффера по ссылке со state (hitId, productId).
   */
  private navigateToOffer(item: ProductSearch): void {
    console.log('[NEW] Header — navigating to offer:', item.brand, item.oem, '| hitId:', item.hitId, '| productId:', item.id);

    this.searchResults.set([]);
    this.searchQuery.set('');

    this.router.navigate(
      ['/layout/offers', item.brand, item.oem],
      { state: { hitId: item.hitId, productId: item.id } },
    );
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
