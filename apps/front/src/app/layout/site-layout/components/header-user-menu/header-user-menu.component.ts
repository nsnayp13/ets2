import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { AccountSearch } from '@common/back-gql/graphql';
import { AuthStore } from '../../../stores';
import { AccountStore } from '../../stores';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { GET_ACCOUNT_SEARCH } from '../../graphql';

/**
 * Контент popover меню пользователя в header.
 * - Текущий пользователь (email)
 * - Поиск аккаунта (клиента) для входа под ним (только для MANAGER)
 * - Кнопка «Выйти»
 *
 * Эмитит closePopover когда нужно закрыть popover (после смены аккаунта или выхода).
 */
@Component({
  selector: 'app-header-user-menu',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, InputTextModule],
  template: `
    <div class="flex flex-col gap-4 w-[280px]">
      <div class="text-sm font-medium text-gray-700 truncate" [title]="userName()">
        {{ userName() }}
      </div>

      @if (isManager()) {
        <div class="flex flex-col gap-2">
          <label class="text-xs font-medium text-gray-500">Войти под клиентом</label>
          <input
            pInputText
            type="text"
            placeholder="Поиск по email или названию..."
            class="w-full"
            [ngModel]="accountSearchQuery()"
            (ngModelChange)="accountSearchQuery.set($event)"
            (keydown.enter)="onAccountSearch()"
          />
          <button
            pButton
            type="button"
            label="Найти"
            class="p-button-outlined p-button-sm"
            [loading]="accountSearchLoading()"
            [disabled]="accountSearchLoading() || !accountSearchQuery().trim()"
            (click)="onAccountSearch()"
          ></button>

          @if (accountSearchResults().length > 0) {
            <div
              class="border border-gray-200 rounded-md divide-y divide-gray-100 max-h-48 overflow-y-auto"
            >
              @for (acc of accountSearchResults(); track acc.id) {
                <button
                  type="button"
                  class="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50 transition-colors flex flex-col gap-0.5"
                  (click)="onSelectAccount(acc)"
                >
                  <span class="font-medium text-gray-900">{{ acc.clientName ?? acc.email }}</span>
                  <span class="text-xs text-gray-500">{{ acc.email }}</span>
                </button>
              }
            </div>
          }
        </div>
      }

      <a
        routerLink="/layout/orders"
        pButton
        type="button"
        label="Мои заказы"
        icon="pi pi-shopping-cart"
        class="p-button-text p-button-sm w-full justify-start"
        (click)="closePopover.emit()"
      ></a>
      <a
        routerLink="/layout/settlements"
        pButton
        type="button"
        label="Взаиморасчёты"
        icon="pi pi-list"
        class="p-button-text p-button-sm w-full justify-start"
        (click)="closePopover.emit()"
      ></a>

      <button
        pButton
        type="button"
        label="Выйти"
        icon="pi pi-sign-out"
        class="p-button-text p-button-sm w-full justify-start"
        (click)="onLogout()"
      ></button>
    </div>
  `,
})
export class HeaderUserMenuComponent {
  private readonly authStore = inject(AuthStore);
  private readonly accountStore = inject(AccountStore);
  private readonly apollo = inject(Apollo);

  /** Родитель должен закрыть popover при emit. */
  closePopover = output<void>();

  readonly isManager = () => this.authStore.role() === 'MANAGER';
  readonly userName = () => this.accountStore.accountDetail()?.email ?? '';

  readonly accountSearchQuery = signal('');
  readonly accountSearchResults = signal<AccountSearch[]>([]);
  readonly accountSearchLoading = signal(false);

  onAccountSearch(): void {
    const query = this.accountSearchQuery().trim();
    if (!query) return;

    this.accountSearchLoading.set(true);
    this.accountSearchResults.set([]);

    firstValueFrom(
      this.apollo
        .watchQuery<{ accountSearch: AccountSearch[] }>({
          query: GET_ACCOUNT_SEARCH,
          variables: { query },
          fetchPolicy: 'network-only',
        })
        .valueChanges.pipe(map((res) => res.data?.accountSearch ?? [])),
    )
      .then((results) => this.accountSearchResults.set(results))
      .catch(() => this.accountSearchResults.set([]))
      .finally(() => this.accountSearchLoading.set(false));
  }

  async onSelectAccount(account: AccountSearch): Promise<void> {
    await this.accountStore.switchAccount(account.id);
    this.accountSearchQuery.set('');
    this.accountSearchResults.set([]);
    this.closePopover.emit();
  }

  onLogout(): void {
    this.authStore.logout();
    this.closePopover.emit();
  }
}
