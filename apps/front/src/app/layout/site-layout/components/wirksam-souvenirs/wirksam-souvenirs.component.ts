import { Component, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { LoyaltyProductOutput } from '@common/back-gql/graphql';
import { GET_WIRKSAM_SOUVENIRS } from '../../graphql/wirksam-souvenirs.query';
import { environment } from '@environments/environment';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { BasketStore } from '../../stores';

const PREVIEW_COUNT = 2;

/**
 * Блок сувениров Wirksam — доступны при покупке от суммы.
 * Компактный рекламный блок: 2 товара + кнопка «Показать остальные», все остальные в модалке.
 * Если ни один не доступен по сумме — сообщение «Вам будут доступны» + кнопка «Показать все сувениры».
 */
@Component({
  selector: 'app-wirksam-souvenirs', 
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ButtonModule, SelectButtonModule],
  template: `
    @if (loading()) {
      <div class="text-slate-600 text-sm py-3">Загрузка сувениров...</div>
    } @else if (items().length === 0) {
      <!-- пусто -->
    } @else {
      <div class="w-full flex flex-row  ">
        <div class="flex-3 w-3/4 min-w-0 bg-black rounded-l-2xl px-20 flex flex-row gap-3 items-center">

          <div class='w-full flex flex-col'>
            <h2 class="text-xl font-bold text-white tracking-tight m-0">Подарки Wirksam</h2>
            @if (availableCount() === 0) {
              <p class="text-sm text-neutral-400 m-0">От {{ minSumForAny() | number: '1.0-0' }} ₽ — сувенир в подарок</p>
            } @else {
              <p class="text-sm text-red-400 m-0">Доступно {{ availableCount() }} {{ availableCount() | i18nPlural: plural }}</p>
            }
          </div>
          <!-- <div class="grid grid-cols-2 gap-2 max-w-xl">
            @for (item of previewItems(); track item.id) { 
              <div class="min-w-0 rounded-lg bg-white p-2">
                <ng-container *ngTemplateOutlet="cardContent; context: { item: item }" />
              </div>
            }
          </div> -->
          <button
            pButton
            type="button"
            [label]="items().length > previewCount ? 'Все сувениры (' + items().length + ')' : 'Все сувениры'"
            class="!rounded-lg !text-sm !font-medium !px-4 !py-2 !bg-red-600 hover:!bg-red-700 !border-red-600 !text-white whitespace-nowrap"
            (click)="openModal()"
          ></button>
        </div>
        <div class="flex-1 w-1/4 shrink-0 flex items-center justify-center  bg-black rounded-r-2xl">
          <img class=" w-full object-contain rounded-r-2xl" src="/assets/images/wirksam.png" alt="Wirksam" />
        </div>
      </div>

      <p-dialog
        header="Все сувениры Wirksam"
        [visible]="modalVisible()"
        (visibleChange)="modalVisible.set($event)"
        [modal]="true"
        [style]="{ width: '90vw', minWidth: '600px', maxWidth: '800px', minHeight: '600px' }"
        [contentStyle]="{ overflow: 'hidden', minHeight: '450px', maxHeight: '70vh', display: 'flex', flexDirection: 'column' }"
        styleClass="rounded-2xl shadow-xl"
      >
        <div class="flex flex-col h-full min-h-[400px]">
          <div class="shrink-0 pb-4 border-b border-slate-200 mb-4 space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <p-selectButton
                [options]="categoryOptionsWithCount()"
                [ngModel]="modalFilterTypeId()"
                (ngModelChange)="modalFilterTypeId.set($event)"
                optionLabel="label"
                optionValue="value"
                class="flex flex-wrap justify-start gap-1"
              />
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sm text-slate-600">Показать:</span>
              <p-selectButton
                [options]="availableToggleOptions"
                [ngModel]="modalFilterAvailableOnly()"
                (ngModelChange)="modalFilterAvailableOnly.set($event)"
                optionLabel="label"
                optionValue="value"
              />
            </div>
          </div>
          <div class="flex-1 min-h-0 overflow-y-auto">
            <div class="grid grid-cols-2 gap-3 py-1">
              @for (item of modalFilteredItemsByAvailable(); track item.id) {
                <div class="rounded-xl bg-slate-50 border border-slate-100 p-4 hover:bg-slate-100 hover:border-red-200/50 transition-all flex flex-col">
                  <ng-container *ngTemplateOutlet="cardContent; context: { item: item }" />
                  <button
                    pButton
                    type="button"
                    [label]="isItemSelected(item) ? 'В корзине' : 'Добавить в корзину'"
                    class="mt-3 w-full !rounded-lg !text-sm"
                    [disabled]="totalWirksam() < (item.basketProgramMinSum ?? 0) || isItemSelected(item)"
                    (click)="addToBasket(item)"
                  ></button>
                </div>
              }
            </div>
          </div>
        </div>
        <ng-template pTemplate="footer">
          <button pButton type="button" label="Закрыть" class="!rounded-xl" (click)="closeModal()"></button>
        </ng-template>
      </p-dialog>
    }

    <ng-template #cardContent let-item="item">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="shrink-0 flex justify-center sm:justify-start">
          @if (item.images?.length && item.images[0]) {
            <img
              [src]="imageUrl(item.images[0].path)"
              [alt]="item.name"
              class="w-20 h-20 object-contain bg-white rounded-lg ring-1 ring-slate-100/80"
            />
          }
        </div>
        <div class="flex flex-col min-w-0">
          <div class="uppercase font-semibold text-slate-800 text-[13px] tracking-wide">{{ item.name }}</div>
          <span class="inline-flex w-fit mt-1.5 rounded-full bg-red-50 text-red-700 text-xs font-semibold px-2.5 py-0.5">
            от {{ item.basketProgramMinSum ?? 0 | number: '1.0-0' }} ₽
          </span>
          @if ((item.products?.length ?? 0) > 1 && hasParamValues(item)) {
            <select
              class="mt-2 border border-slate-200 bg-white py-1.5 px-2 rounded-lg text-xs text-slate-700 max-w-full focus:ring-2 focus:ring-red-300/50 focus:border-red-500"
              [ngModel]="getSelectedParamId(item)"
              (ngModelChange)="setSelectedParamId(item.id, $event)"
            >
              @for (p of item.products ?? []; track p.id) {
                <option [value]="p.id">{{ p.param || p.name }}</option>
              }
            </select>
          } @else if (item.products?.length === 1 && item.products?.[0]?.param) {
            <span class="text-xs text-slate-600 mt-1">{{ item.products?.[0]?.param }}</span>
          }
          @if (getSrok(item) > 0) {
            <span class="text-xs text-slate-500 mt-1">доставка через {{ getSrok(item) }} дн</span>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class WirksamSouvenirsComponent {
  private readonly apollo = inject(Apollo);
  private readonly basketStore = inject(BasketStore);

  /** Сумма Wirksam в корзине (для блока "еще X руб"). По умолчанию 0. */
  totalWirksam = input<number>(0);

  /** Выбранный param id по item id (для селекта варианта). */
  private readonly selectedParamByItemId = signal<Record<string, string>>({});

  private readonly _raw = signal<LoyaltyProductOutput[]>([]);
  private readonly _loading = signal(true);

  readonly loading = this._loading.asReadonly();

  /** Только сувениры программы корзины (basketProgram). */
  readonly items = computed(() =>
    this._raw().filter((p) => p.basketProgram === true)
  );

  readonly previewCount = PREVIEW_COUNT;

  /** Превью для блока: первые previewCount товаров. */
  readonly previewItems = computed(() => this.items().slice(0, this.previewCount));

  /** Сколько сувениров уже доступно по сумме Wirksam. */
  readonly availableCount = computed(() => {
    const sum = this.totalWirksam();
    return this.items().filter((p) => (p.basketProgramMinSum ?? 0) <= sum).length;
  });

  /** Минимальная сумма для доступа хотя бы к одному сувениру. */
  readonly minSumForAny = computed(() => {
    const arr = this.items().map((p) => p.basketProgramMinSum ?? 0).filter((n) => n > 0);
    return arr.length ? Math.min(...arr) : 0;
  });

  readonly plural: { [key: string]: string } = {
    one: 'сувенир',
    few: 'сувенира',
    many: 'сувениров',
    other: 'сувениров',
  };

  /** Опции переключателя с количеством товаров (count) по категориям. */
  readonly categoryOptionsWithCount = computed(() => {
    const list = this.items();
    const count = (typeId: number | null) =>
      typeId === null ? list.length : list.filter((p) => p.typeId === typeId).length;
    return [
      { label: `Все сувениры (${count(null)})`, value: null as number | null },
      { label: `Одежда (${count(1)})`, value: 1 },
      { label: `Спецодежда (${count(2)})`, value: 2 },
      { label: `Аксессуары (${count(3)})`, value: 3 },
      { label: `Инструмент (${count(4)})`, value: 4 },
    ];
  });

  modalVisible = signal(false);
  /** Выбранная категория в модалке: null = все, 1–4 = typeId. */
  modalFilterTypeId = signal<number | null>(null);

  /** Список сувениров в модалке с учётом выбранной категории. */
  readonly modalFilteredItems = computed(() => {
    const id = this.modalFilterTypeId();
    const list = this.items();
    if (id === null) return list;
    return list.filter((p) => p.typeId === id);
  });

  /** Только доступные (по сумме) или все. */
  modalFilterAvailableOnly = signal<boolean>(true);

  readonly availableToggleOptions = [
    { label: 'Доступные', value: true },
    { label: 'Все', value: false },
  ];

  /** Список в модалке: по категории + фильтр «Доступные»/«Все». */
  readonly modalFilteredItemsByAvailable = computed(() => {
    const list = this.modalFilteredItems();
    if (this.modalFilterAvailableOnly()) {
      const sum = this.totalWirksam();
      return list.filter((p) => (p.basketProgramMinSum ?? 0) <= sum);
    }
    return list;
  });

  openModal(): void {
    this.modalFilterTypeId.set(null);
    this.modalFilterAvailableOnly.set(true);
    this.modalVisible.set(true);
  }

  closeModal(): void {
    this.modalVisible.set(false);
  }

  constructor() {
    this.apollo
      .query<{ loyaltyProductsAccountCtx: LoyaltyProductOutput[] }>({
        query: GET_WIRKSAM_SOUVENIRS,
        fetchPolicy: 'network-only',
      })
      .pipe(
        map((res) => res.data?.loyaltyProductsAccountCtx ?? [])
      )
      .subscribe({
        next: (list) => {
          this._raw.set(list);
          this._loading.set(false);
        },
        error: () => this._loading.set(false),
      });
  }

  imageUrl(path: string): string {
    const base = (environment as { apiUrlImages?: string }).apiUrlImages ?? '';
    return path ? (path.startsWith('http') ? path : base + path) : '';
  }

  hasParamValues(item: LoyaltyProductOutput): boolean {
    return item.products?.some((p) => (p.param ?? '').trim() !== '') ?? false;
  }

  getSrok(item: LoyaltyProductOutput): number {
    if (!item.products?.length) return 0;
    const first = item.products[0];
    const offers = first.offers ?? [];
    if (offers.length === 0) return 0;
    return Math.max(...offers.map((o) => o.srok ?? 0), 0);
  }

  getSelectedParamId(item: LoyaltyProductOutput): string {
    const products = item.products;
    if (!products?.length) return '';
    const id = this.selectedParamByItemId()[item.id];
    if (id && products.some((p) => p.id === id)) return id;
    return products[0].id;
  }

  setSelectedParamId(itemId: string, paramId: string): void {
    this.selectedParamByItemId.update((m) => ({ ...m, [itemId]: paramId }));
  }

  isItemSelected(item: LoyaltyProductOutput): boolean {
    const selected = this.basketStore.selectedSouvenirForActiveBasket();
    if (!selected) return false;
    return item.products?.some((p) => p.id === selected.paramId) ?? false;
  }

  addToBasket(item: LoyaltyProductOutput): void {
    const paramId = this.getSelectedParamId(item);
    const product = item.products?.find((p) => p.id === paramId);
    if (!product) return;
    this.basketStore.setSouvenirSelection({
      loyaltyProductName: item.name,
      paramId: product.id,
      paramValue: product.param ?? null,
      basketProgramMinSum: item.basketProgramMinSum ?? 0,
      imagePath: item.images?.[0]?.path ?? null,
    });
  }
}
