import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { GET_CREDIT } from '../../graphql';
import { AccountStore } from '../../stores';

export interface SettlementRow {
  company_name?: string | null;
  dog_name?: string | null;
  doc?: string | null;
  period?: string | null;
  balance_beg?: number | null;
  debit?: number | null;
  credit1?: number | null;
  balance_end?: number | null;
}

/**
 * Страница «Взаиморасчёты» — таблица операций по компании из getCredit (settlements).
 */
@Component({
  selector: 'app-settlements-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-7xl mx-auto">
      <div class="mb-4">
        <h1 class="text-2xl font-semibold">Взаиморасчёты</h1>
        <p class="text-sm text-gray-500 mt-1">
          Аккаунт: <strong class="text-gray-800">{{ accountName() }}</strong>
        </p>
      </div>

      @if (loading()) {
        <p class="text-gray-500 py-8">Загрузка взаиморасчётов...</p>
      } @else if (error()) {
        <p class="text-red-600 py-8">{{ error() }}</p>
      } @else if (settlements().length === 0) {
        <p class="text-gray-500 py-8">Нет данных по взаиморасчётам для текущего аккаунта.</p>
      } @else {
        <div class="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow">
          <table class="min-w-full text-sm">
            <thead class="bg-gray-100 text-left text-xs font-medium text-gray-600 uppercase tracking-wide">
              <tr>
                <th class="px-4 py-3">Контрагент</th>
                <th class="px-4 py-3">Договор</th>
                <th class="px-4 py-3">Хоз. операция</th>
                <th class="px-4 py-3">Дата</th>
                <th class="px-4 py-3 text-right">Остаток на начало</th>
                <th class="px-4 py-3 text-right">Расход</th>
                <th class="px-4 py-3 text-right">Приход</th>
                <th class="px-4 py-3 text-right">Остаток на конец</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (row of settlements(); track $index) {
                <tr class="hover:bg-gray-50/50">
                  <td class="px-4 py-2.5 text-gray-800">{{ row.company_name ?? '—' }}</td>
                  <td class="px-4 py-2.5 text-gray-700">{{ row.dog_name ?? '—' }}</td>
                  <td class="px-4 py-2.5 text-gray-700 max-w-[200px] truncate" [title]="row.doc ?? ''">
                    {{ row.doc ?? '—' }}
                  </td>
                  <td class="px-4 py-2.5 text-gray-600">
                    {{ row.period ? (row.period | date) : '—' }}
                  </td>
                  <td class="px-4 py-2.5 text-right font-mono">{{ formatNum(row.balance_beg) }}</td>
                  <td class="px-4 py-2.5 text-right font-mono">{{ formatNum(row.debit) }}</td>
                  <td class="px-4 py-2.5 text-right font-mono">{{ formatNum(row.credit1) }}</td>
                  <td class="px-4 py-2.5 text-right font-mono">{{ formatNum(row.balance_end) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class SettlementsPageComponent {
  private readonly apollo = inject(Apollo);
  private readonly accountStore = inject(AccountStore);

  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);
  private readonly _settlements = signal<SettlementRow[]>([]);

  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly settlements = this._settlements.asReadonly();
  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

  constructor() {
    this.load();
  }

  private load(): void {
    this._loading.set(true);
    this._error.set(null);
    this.apollo
      .watchQuery<{ getCredit: { settlements: SettlementRow[] } }>({
        query: GET_CREDIT,
      })
      .valueChanges.subscribe({
        next: (res) => {
          this._loading.set(false);
          const list = res.data?.getCredit?.settlements ?? [];
          this._settlements.set(list);
        },
        error: (err) => {
          this._loading.set(false);
          this._error.set(err?.message ?? 'Ошибка загрузки взаиморасчётов');
          this._settlements.set([]);
        },
      });
  }

  formatNum(value: number | null | undefined): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' ₽';
  }
}
