import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { Order } from '@common/back-gql/graphql';
import { GET_ORDERS } from '../../graphql';
import { AccountStore } from '../../stores';

/**
 * Страница «Мои заказы» — список заказов текущего аккаунта из ordersAccountCtx.
 */
@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-7xl mx-auto">
      <div class="mb-4">
        <h1 class="text-2xl font-semibold">Мои заказы</h1>
        <p class="text-sm text-gray-500 mt-1">
          Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong>
        </p>
      </div>

      @if (loading()) {
        <p class="text-gray-500 py-8">Загрузка заказов...</p>
      } @else if (error()) {
        <p class="text-red-600 py-8">{{ error() }}</p>
      } @else if (orders().length === 0) {
        <p class="text-gray-500 py-8">Нет заказов для текущего аккаунта.</p>
      } @else {
        <div class="flex flex-col gap-6">
          @for (order of orders(); track order.id) {
            <div class="rounded-xl border border-gray-200 bg-white shadow overflow-hidden">
              <div class="px-4 py-3 bg-gray-50 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-4">
                  <span class="font-semibold text-gray-800">Заказ № {{ order.id }}</span>
                  <span class="text-sm text-gray-500">
                    {{ order.dateCreate ? (order.dateCreate | date:'dd.MM.yyyy HH:mm') : '—' }}
                  </span>
                </div>
                <div class="flex items-center gap-3">
                  <span class="text-sm font-medium text-gray-700">Сумма: {{ formatSum(order.sum) }}</span>
                  @if (order.comment) {
                    <span class="text-xs text-gray-500 max-w-[200px] truncate" [title]="order.comment">
                      {{ order.comment }}
                    </span>
                  }
                </div>
              </div>
              <div class="overflow-x-auto">
                <table class="min-w-full text-sm">
                  <thead class="bg-gray-100/80 text-left text-xs font-medium text-gray-600 uppercase tracking-wide">
                    <tr>
                      <th class="px-4 py-2">Товар</th>
                      <th class="px-4 py-2 text-right">Цена</th>
                      <th class="px-4 py-2 text-right">Кол-во</th>
                      <th class="px-4 py-2 text-right">Сумма</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    @for (item of order.items ?? []; track item.id) {
                      <tr class="hover:bg-gray-50/50">
                        <td class="px-4 py-2.5 text-gray-800">
                          {{ item.brand ?? '' }} {{ item.oem ?? '' }}
                          @if (item.name) {
                            <span class="text-gray-500 block text-xs truncate max-w-[300px]">{{ item.name }}</span>
                          }
                        </td>
                        <td class="px-4 py-2.5 text-right font-mono">{{ formatNum(item.price) }}</td>
                        <td class="px-4 py-2.5 text-right">{{ item.qty ?? 0 }}</td>
                        <td class="px-4 py-2.5 text-right font-mono">{{ formatLineSum(item) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class OrdersPageComponent {
  private readonly apollo = inject(Apollo);
  private readonly accountStore = inject(AccountStore);

  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);
  private readonly _orders = signal<Order[]>([]);

  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly orders = this._orders.asReadonly();
  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

  constructor() {
    this.load();
  }

  private load(): void {
    this._loading.set(true);
    this._error.set(null);
    this.apollo
      .watchQuery<{ ordersAccountCtx: Order[] }>({
        query: GET_ORDERS,
      })
      .valueChanges.subscribe({
        next: (res) => {
          this._loading.set(false);
          const list = res.data?.ordersAccountCtx ?? [];
          this._orders.set(list);
        },
        error: (err) => {
          this._loading.set(false);
          this._error.set(err?.message ?? 'Ошибка загрузки заказов');
          this._orders.set([]);
        },
      });
  }

  formatNum(value: number | null | undefined): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' ₽';
  }

  formatSum(value: number | null | undefined): string {
    return this.formatNum(value);
  }

  formatLineSum(item: { price?: number | null; qty?: number | null }): string {
    const p = item.price ?? 0;
    const q = item.qty ?? 0;
    return this.formatNum(p * q);
  }
}
