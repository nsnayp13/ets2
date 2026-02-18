import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { GET_CREDIT } from '../../graphql';
import { AccountStore } from '../../stores';

/** Строка из getCredit (credits или settlements) — все поля как в старом siteapi */
export interface CreditRow {
  company_name?: string | null;
  dog_name?: string | null;
  doc?: string | null;
  period?: string | null;
  debt_payment_term?: number | null;
  due_date?: string | null;
  balance_beg?: number | null;
  debit?: number | null;
  credit1?: number | null;
  balance_end?: number | null;
  odz?: number | null;
  pdz?: number | null;
  gdz?: number | null;
  days_past_due?: number | null;
}

/** Группа по контрагенту: имя + список договоров с агрегатами и строками (взаиморасчёты) */
export interface CompanyGroup {
  companyName: string;
  contracts: ContractGroup[];
}

/** Группа по договору для взаиморасчётов */
export interface ContractGroup {
  contractName: string;
  balance_beg: number;
  balance_end: number;
  debit_sum: number;
  credit1_sum: number;
  rows: CreditRow[];
}

/** Агрегаты по договору для дебиторской задолженности (как в etsgroup9) */
export interface CreditContractData {
  reals_sum: number;
  pdz: number;
  odz: number;
  gdz: number;
  days: number;
  rows: CreditRow[];
}

/** Группа по контрагенту для дебиторской задолженности */
export interface CreditCompanyGroup {
  companyName: string;
  contracts: { contractName: string; data: CreditContractData }[];
}

/**
 * Страница «Взаиморасчёты» и «Дебиторская задолженность» — как в etsgroup9 /credit.
 * Две вкладки, группировка по контрагенту и договору, те же колонки и итоги.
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

      <!-- Вкладки как в etsgroup9 -->
      <div class="flex border-b border-gray-200 mb-4">
        <button
          type="button"
          class="px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors"
          [class.border-blue-600]="creditMode()"
          [class.text-blue-600]="creditMode()"
          [class.border-transparent]="!creditMode()"
          [class.text-gray-500]="!creditMode()"
          (click)="creditMode.set(true)"
        >
          Дебиторская задолженность
        </button>
        <button
          type="button"
          class="px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors"
          [class.border-blue-600]="!creditMode()"
          [class.text-blue-600]="!creditMode()"
          [class.border-transparent]="creditMode()"
          [class.text-gray-500]="creditMode()"
          (click)="creditMode.set(false)"
        >
          Взаиморасчёты
        </button>
      </div>

      @if (loading()) {
        <p class="text-gray-500 py-8">Загрузка...</p>
      } @else if (error()) {
        <p class="text-red-600 py-8">{{ error() }}</p>
      } @else if (creditMode()) {
        <!-- Дебиторская задолженность: таблица как в etsgroup9 -->
        @if (creditGroupedData().length === 0) {
          <p class="text-gray-500 py-8">Нет данных по дебиторской задолженности.</p>
        } @else {
          <div class="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow">
            <table class="min-w-full text-sm">
              <thead class="bg-gray-100 text-left text-xs font-medium text-gray-600 uppercase tracking-wide">
                <tr>
                  <th class="px-4 py-3">Дата реализации</th>
                  <th class="px-4 py-3">Реализация</th>
                  <th class="px-4 py-3">Отсрочка</th>
                  <th class="px-4 py-3">Срок оплаты</th>
                  <th class="px-4 py-3 text-right">Сумма реализации</th>
                  <th class="px-4 py-3 text-right">Остаток на начало</th>
                  <th class="px-4 py-3 text-right">Остаток на конец</th>
                  <th class="px-4 py-3 text-right" title="Общая дебиторская задолженность">ОДЗ</th>
                  <th class="px-4 py-3 text-right" title="Просроченная дебиторская задолженность">ПДЗ</th>
                  <th class="px-4 py-3 text-right" title="Грядущая дебиторская задолженность">ГДЗ</th>
                  <th class="px-4 py-3 text-right">Дней просрочено</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (company of creditGroupedData(); track company.companyName) {
                  <tr class="bg-gray-50 border-t-2 border-gray-200">
                    <td class="px-4 py-2.5 font-semibold text-gray-800" colspan="11">
                      {{ company.companyName || '—' }}
                    </td>
                  </tr>
                  @for (contract of company.contracts; track contract.contractName) {
                    <tr class="bg-amber-50/50 font-medium">
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2 text-gray-800">{{ contract.contractName || '—' }}</td>
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.data.reals_sum) }}</td>
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.data.odz) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.data.pdz) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.data.gdz) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ contract.data.days }}</td>
                    </tr>
                    @for (row of contract.data.rows; track (row.period ?? '') + (row.doc ?? '') + $index) {
                      <tr class="hover:bg-gray-50/50">
                        <td class="px-4 py-2 text-gray-600">{{ row.period ? (row.period | date) : '—' }}</td>
                        <td class="px-4 py-2 text-gray-700 max-w-[200px] truncate" [title]="row.doc ?? ''">
                          {{ row.doc ?? '—' }}
                        </td>
                        <td class="px-4 py-2 text-gray-600">{{ row.debt_payment_term ?? '—' }}</td>
                        <td class="px-4 py-2 text-gray-600">{{ row.due_date ? (row.due_date | date) : '—' }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.debit) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.balance_beg) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.balance_end) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.odz) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.pdz) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.gdz) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ rowDays(row) }}</td>
                      </tr>
                    }
                  }
                }
              </tbody>
            </table>
          </div>
        }
      } @else {
        <!-- Взаиморасчёты -->
        @if (groupedSettlements().length === 0) {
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
                @for (company of groupedSettlements(); track company.companyName) {
                  <tr class="bg-gray-50 border-t-2 border-gray-200">
                    <td class="px-4 py-2.5 font-semibold text-gray-800" colspan="8">
                      {{ company.companyName || '—' }}
                    </td>
                  </tr>
                  @for (contract of company.contracts; track contract.contractName) {
                    <tr class="bg-amber-50/50 font-medium">
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2 text-gray-800">{{ contract.contractName || '—' }}</td>
                      <td class="px-4 py-2 text-gray-500 italic">Итого</td>
                      <td class="px-4 py-2"></td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.balance_beg) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.debit_sum) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.credit1_sum) }}</td>
                      <td class="px-4 py-2 text-right font-mono">{{ formatNum(contract.balance_end) }}</td>
                    </tr>
                    @for (row of contract.rows; track (row.period ?? '') + (row.doc ?? '') + $index) {
                      <tr class="hover:bg-gray-50/50">
                        <td class="px-4 py-2 text-gray-400"></td>
                        <td class="px-4 py-2 text-gray-500"></td>
                        <td class="px-4 py-2 text-gray-700 max-w-[200px] truncate" [title]="row.doc ?? ''">
                          {{ row.doc ?? '—' }}
                        </td>
                        <td class="px-4 py-2 text-gray-600">
                          {{ row.period ? (row.period | date) : '—' }}
                        </td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.balance_beg) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.debit) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.credit1) }}</td>
                        <td class="px-4 py-2 text-right font-mono">{{ formatNum(row.balance_end) }}</td>
                      </tr>
                    }
                  }
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>
  `,
})
export class SettlementsPageComponent {
  private readonly apollo = inject(Apollo);
  private readonly accountStore = inject(AccountStore);

  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);
  private readonly _credits = signal<CreditRow[]>([]);
  private readonly _settlements = signal<CreditRow[]>([]);

  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly creditMode = signal(true);
  readonly accountName = computed(() => this.accountStore.clientName() ?? '—');

  /** Дебиторская задолженность: группировка по контрагенту и договору (как в etsgroup9) */
  readonly creditGroupedData = computed<CreditCompanyGroup[]>(() => {
    const list = this._credits();
    const data: Record<
      string,
      Record<string, { reals_sum: number; pdz: number; odz: number; gdz: number; days: number; rows: CreditRow[] }>
    > = {};
    for (const row of list) {
      const companyName = row.company_name ?? '';
      const contractName = row.dog_name ?? '';
      if (!data[companyName]) data[companyName] = {};
      if (!data[companyName][contractName]) {
        data[companyName][contractName] = {
          reals_sum: 0,
          pdz: 0,
          odz: 0,
          gdz: 0,
          days: 0,
          rows: [],
        };
      }
      const g = data[companyName][contractName];
      g.reals_sum += Number(row.debit) || 0;
      g.pdz += Number(row.pdz) || 0;
      g.odz += Number(row.odz) || 0;
      g.gdz += Number(row.gdz) || 0;
      const pdzVal = Number(row.pdz) || 0;
      let rowDays = 0;
      if (pdzVal > 0 && row.period) {
        const date1 = new Date(row.period);
        const date2 = new Date();
        const diffDays = Math.ceil(Math.abs(date2.getTime() - date1.getTime()) / (1000 * 3600 * 24));
        const term = Number(row.debt_payment_term) || 0;
        rowDays = Math.max(0, diffDays - term - 1);
      } else if (row.days_past_due != null) {
        rowDays = Number(row.days_past_due) || 0;
      }
      g.days = Math.max(g.days, rowDays);
      g.rows.push(row);
    }
    const result: CreditCompanyGroup[] = [];
    for (const companyName of Object.keys(data).sort()) {
      const contracts: { contractName: string; data: CreditContractData }[] = [];
      for (const contractName of Object.keys(data[companyName]).sort()) {
        const g = data[companyName][contractName]!;
        const sorted = [...g.rows].sort((a, b) => String(b.period || '').localeCompare(String(a.period || '')));
        contracts.push({
          contractName,
          data: {
            reals_sum: g.reals_sum,
            pdz: g.pdz,
            odz: g.odz,
            gdz: g.gdz,
            days: g.days,
            rows: sorted,
          },
        });
      }
      result.push({ companyName, contracts });
    }
    return result;
  });

  /** Взаиморасчёты: группировка по контрагенту и договору */
  readonly groupedSettlements = computed<CompanyGroup[]>(() => {
    const list = this._settlements();
    const data: Record<
      string,
      Record<string, { balance_beg: number; balance_end: number; debit_sum: number; credit1_sum: number; rows: CreditRow[] }>
    > = {};
    for (const row of list) {
      const companyName = row.company_name ?? '';
      const contractName = row.dog_name ?? '';
      if (!data[companyName]) data[companyName] = {};
      if (!data[companyName][contractName]) {
        data[companyName][contractName] = {
          balance_beg: 0,
          balance_end: 0,
          debit_sum: 0,
          credit1_sum: 0,
          rows: [],
        };
      }
      const g = data[companyName][contractName];
      g.rows.push(row);
      g.debit_sum += Number(row.debit) || 0;
      g.credit1_sum += Number(row.credit1) || 0;
    }
    const result: CompanyGroup[] = [];
    for (const companyName of Object.keys(data).sort()) {
      const contracts: ContractGroup[] = [];
      for (const contractName of Object.keys(data[companyName]).sort()) {
        const g = data[companyName][contractName]!;
        const sorted = [...g.rows].sort((a, b) => String(a.period || '').localeCompare(String(b.period || '')));
        const balance_beg = sorted.length ? Number(sorted[0].balance_beg) || 0 : 0;
        const balance_end = sorted.length ? Number(sorted[sorted.length - 1].balance_end) || 0 : 0;
        contracts.push({
          contractName,
          balance_beg,
          balance_end,
          debit_sum: g.debit_sum,
          credit1_sum: g.credit1_sum,
          rows: sorted,
        });
      }
      result.push({ companyName, contracts });
    }
    return result;
  });

  constructor() {
    this.load();
  }

  private load(): void {
    this._loading.set(true);
    this._error.set(null);
    this.apollo
      .watchQuery<{ getCredit: { credits: CreditRow[]; settlements: CreditRow[] } }>({
        query: GET_CREDIT,
      })
      .valueChanges.subscribe({
        next: (res) => {
          this._loading.set(false);
          this._credits.set(res.data?.getCredit?.credits ?? []);
          this._settlements.set(res.data?.getCredit?.settlements ?? []);
        },
        error: (err) => {
          this._loading.set(false);
          this._error.set(err?.message ?? 'Ошибка загрузки');
          this._credits.set([]);
          this._settlements.set([]);
        },
      });
  }

  /** Дней просрочено для строки (как в etsgroup9: по period и debt_payment_term или days_past_due) */
  rowDays(row: CreditRow): number | string {
    const pdzVal = Number(row.pdz) || 0;
    if (pdzVal > 0 && row.period) {
      const date1 = new Date(row.period);
      const date2 = new Date();
      const diffDays = Math.ceil(Math.abs(date2.getTime() - date1.getTime()) / (1000 * 3600 * 24));
      const term = Number(row.debt_payment_term) || 0;
      return Math.max(0, diffDays - term - 1);
    }
    if (row.days_past_due != null) return Number(row.days_past_due) ?? '—';
    return '—';
  }

  formatNum(value: number | null | undefined): string {
    if (value == null) return '—';
    return (
      new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' ₽'
    );
  }
}
