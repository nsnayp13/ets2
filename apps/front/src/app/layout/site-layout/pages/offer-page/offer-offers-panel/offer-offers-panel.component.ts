import { Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OfferCalculated } from '@common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { SelectButtonModule } from 'primeng/selectbutton';
import { PrimeTemplate } from 'primeng/api';
import { AddToBasketButtonComponent } from '../../../components/add-to-basket-button/add-to-basket-button.component';

export type OfferViewMode = 'list' | 'groupedByBrand';

/** Группа офферов по productId (один товар = бренд + артикул). */
export interface BrandGroup {
  productId: number;
  brand: string;
  oem: string;
  offers: OfferCalculated[];
}

/** Признаки комплекта для товара: может быть и комплектом, и входить в комплект одновременно. */
export interface KitBadgeFlags {
  isKit: boolean;
  isInKit: boolean;
}

/** Миниатюра фото товара для отображения в заголовке группы (productId — для фильтра по группе). */
export interface ProductImageThumb {
  id: number;
  path: string;
  /** Совпадает с productId группы; может быть null из GraphQL (Maybe). */
  productId?: number | null;
}

/**
 * Панель предложений (offers). Не знает о комплектах и контексте — только отображает
 * переданные offers, заголовок и опциональную кнопку «Назад».
 * Родитель прокидывает headerTitle и showBackButton; при клике «Назад» эмитится back.
 * Фильтр «только в наличии» оставляет офферы с delivery.srok === 0.
 * Вид: список или сгруппированный по бренду (логика группировки как в offers-list).
 */
@Component({
  selector: 'app-offer-offers-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, TooltipModule, ToggleSwitchModule, SelectButtonModule, PrimeTemplate, AddToBasketButtonComponent],
  template: `
    <div class="flex-1 min-w-0 bg-white rounded-2xl px-0 py-4 md:p-4 shadow-xl min-h-[600px]">
      <!-- Заголовок: на мобилке 2 строки — заголовок, затем фильтры -->
      <div class="flex flex-col md:flex-row md:items-center gap-3 mb-3">
        <div class="flex items-center gap-3 min-w-0">
          @if (showBackButton()) {
            <button
              pButton
              type="button"
              icon="pi pi-arrow-left"
              label="Назад"
              class="p-button-secondary p-button-sm"
              (click)="back.emit()"
            ></button>
          }
          <div class="flex flex-col min-w-0">
            <span class="text-lg font-semibold">{{ headerTitle() }}</span>
            <span class="text-sm text-gray-400">
              Найдено {{ offers().length }} предложений
              @if (onlyInStock() && offers().length > filteredOffers().length) {
                , {{ offers().length - filteredOffers().length }} скрыто фильтрами
              }
            </span>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3 w-full md:w-auto md:ml-auto">
          <label class="flex items-center gap-2 cursor-pointer">
            <p-toggleSwitch [(ngModel)]="onlyInStockValue" (ngModelChange)="onOnlyInStockChange($event)"></p-toggleSwitch>
            <span class="text-sm whitespace-nowrap">Только в наличии</span>
          </label>
          <p-selectButton
            [options]="viewModeOptions"
            [(ngModel)]="viewModeValue"
            (ngModelChange)="onViewModeChange($event)"
            optionLabel="label"
            optionValue="value"
          />
        </div>
      </div>

      <!-- Таблица offers (плоский список или по группам брендов) -->
      @if (offersLoading()) {
        <p class="text-gray-500 text-sm">Загрузка предложений...</p>
      } @else if (filteredOffers().length === 0) {
        <p class="text-gray-400 text-sm">Нет предложений</p>
      } @else if (viewMode() === 'list') {
        <div class="flex flex-col">
          @for (offer of filteredOffers(); track offer.id) {
            <div class="flex items-center w-full gap-4 py-3">
              <div class="flex items-center gap-3 min-w-0 flex-[0_0_38%] shrink-0">
                <img
                  [src]="'https://old.etsgroup.ru/img_serv/brands/' + offer.brand + '.png'"
                  [alt]="offer.brand"
                  class="w-[30px] h-[30px] shrink-0 grayscale opacity-80 object-contain"
                />
                <div class="flex flex-col min-w-0">
                  <span class="text-sm truncate">{{ offer.brand }} <span class="font-semibold">{{ offer.oem }}</span></span>
                  <span class="text-xs text-gray-500 truncate">{{ offer.name }}</span>
                  @if (offer.weight) {
                    <span class="text-xs text-gray-400 max-md:hidden">Вес: {{ offer.weight }}</span>
                  }
                </div>
              </div>
              <div class="flex items-center gap-3 flex-[0_0_18%] shrink-0 text-xs">
                <span class="text-gray-500 truncate">{{ offer.pricelist.shortName }}</span>
              </div>
              <div class="flex items-center gap-4 text-xs text-gray-500 min-w-0 flex-[1_1_0]">
                <span>Остаток: {{ offer.rest }}</span>
              </div>
              <div class="flex items-center justify-end shrink-0 w-[5.5rem] text-right">
                @if (offer.prices.specialPrice) {
                  <span class="text-orange-600 font-medium whitespace-nowrap">{{ offer.prices.specialPrice | number:'1.0-0' }} ₽</span>
                } @else {
                  <span class="font-semibold whitespace-nowrap">{{ offer.prices.price | number:'1.0-0' }} ₽</span>
                }
              </div>
              <div class="flex items-center justify-end shrink-0 w-[6rem]">
                @if (showDeliverySwitcher(offer)) {
                  <p-selectButton 
                    [options]="getDeliverySwitcherOptions(offer)"
                    [ngModel]="getDeliveryAvia(offer)"
                    (ngModelChange)="setDeliveryAvia(offer.id, $event)"
                    optionLabel="term"
                    optionValue="value"
                    styleClass="whitespace-nowrap inline-flex flex-nowrap shrink-0 text-xs" 
                  > 
                    <ng-template pTemplate="item" let-option>
                      <i [class]="option.icon" class="mr-1"></i>
                      <span>{{ option.term }}</span>
                    </ng-template>
                  </p-selectButton>
                } @else if (isInStock(offer)) {
                  <span class="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">В наличии</span>
                } @else {
                  <span class="text-xs text-gray-500">{{ getAutoTerm(offer) }}</span>
                }
              </div>
              <div class="flex items-center justify-end shrink-0 w-[8rem]">
                <app-add-to-basket-button
                  [isInCart]="!!offer.basketItem"
                  [quantityInCart]="offer.basketItem?.quantity ?? 0"
                  [multiplicity]="offer.multyQty ?? 1"
                  [rest]="offer.rest"
                  (addToBasket)="handleAddToBasket(offer, $event)"
                  (removeFromBasket)="handleRemoveFromBasket(offer)"
                />
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="flex flex-col gap-3">
          @for (item of groupsWithVisible(); track item.index) {
            <div class="relative border border-gray-200 rounded-lg bg-white overflow-visible px-2 md:px-0">
              <div class="flex items-center justify-between gap-2 px-0 py-2 md:px-4 text-sm font-semibold text-gray-600">
                <!-- Слева: бренд и артикул (на мобилке только они) -->
                <div class="flex items-center gap-3 min-w-0 shrink">
                  <img
                    [src]="'https://old.etsgroup.ru/img_serv/brands/' + item.group.brand + '.png'"
                    [alt]="item.group.brand"
                    class="w-7 h-7 shrink-0 grayscale opacity-80"
                  />
                  <div class="min-w-0">
                    <span class="block">{{ item.group.brand }}</span>
                    <span class="block text-gray-500 font-normal">{{ item.group.oem }}</span>
                  </div>
                </div>
                <!-- Справа: миниатюры и бейджи «Комплект» / «В комплекте» -->
                <div class="flex items-center gap-1.5 shrink-0">
                  @if (getImagesForGroup(item.group.productId).length > 0) {
                    <div class="flex items-center gap-1.5">
                      @for (img of getImagesForGroup(item.group.productId); track img.id) {
                        <img
                          [src]="'https://api.etsgroup.ru/productImages' + img.path"
                          [alt]="item.group.brand + ' ' + item.group.oem"
                          class="w-9 h-9 rounded border border-gray-200 object-cover bg-gray-50"
                        />
                      }
                    </div>
                  }
                  @if (item.group.offers[0]?.weight) {
                    <span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 shrink-0">
                      Вес: {{ item.group.offers[0].weight }}
                    </span>
                  }
                  @if (isGroupInCatalogs(item.group)) {
                    <button
                      pButton
                      type="button"
                      icon="pi pi-book"
                      class="p-button-rounded p-button-text p-button-sm shrink-0"
                      pTooltip="Каталоги"
                      (click)="openCatalog.emit(item.group.productId); $event.stopPropagation()"
                    ></button>
                  }
                  @if (getKitBadge(item.group.productId); as flags) {
                    <div class="flex items-center gap-1">
                      @if (flags.isKit) {
                        <button
                          type="button"
                          class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium cursor-pointer border-0 bg-gray-100 text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400"
                          title="Является комплектом"
                          (click)="$event.stopPropagation(); badgeClick.emit({ productId: item.group.productId })"
                        >
                          Комплект
                        </button>
                      }
                      @if (flags.isInKit) {
                        <button
                          type="button"
                          class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium cursor-pointer border-0 bg-gray-100 text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400"
                          title="Входит в комплект"
                          (click)="$event.stopPropagation(); badgeClick.emit({ productId: item.group.productId })"
                        >
                          В комплекте
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>
              @for (offer of item.visibleOffers; track offer.id) {
                <div class="flex items-center w-full gap-2 px-0 py-3 md:gap-4 md:px-4">
                  <!-- На мобильном: три равных блока (flex-1); на десктопе — пять колонок через md:contents -->
                  <div class="flex flex-col gap-0.5 flex-1 min-w-0 md:contents md:flex-initial">
                    <span class="text-gray-500 truncate text-xs md:flex-[0_0_14%]">{{ offer.pricelist.shortName }}</span>
                    <div class="flex flex-col min-w-0 flex-[1_1_0] shrink-0 max-md:hidden">
                      <span class="text-sm text-gray-700 truncate">{{ offer.name }}</span>
                      @if (offer.weight) {
                        <span class="text-xs text-gray-400">Вес: {{ offer.weight }}</span>
                      }
                    </div>
                    <div class="flex items-center justify-start md:justify-end shrink-0 w-full md:w-[6rem]">
                      @if (showDeliverySwitcher(offer)) {
                        <p-selectButton
                          [options]="getDeliverySwitcherOptions(offer)"
                          [ngModel]="getDeliveryAvia(offer)"
                          (ngModelChange)="setDeliveryAvia(offer.id, $event)"
                          optionLabel="term"
                          optionValue="value"
                          styleClass="whitespace-nowrap inline-flex flex-nowrap shrink-0 text-xs p-1"  
                        >
                          <ng-template pTemplate="item" let-option>
                            <i [class]="option.icon"></i>
                            <span>{{ option.term }}</span>
                          </ng-template>
                        </p-selectButton>
                      } @else if (isInStock(offer)) {
                        <span class="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">В наличии</span>
                      } @else {
                        <span class="text-xs text-gray-500">{{ getAutoTerm(offer) }}</span>
                      }
                    </div>
                  </div>
                  <div class="flex flex-1 min-w-0 items-center justify-end shrink-0 text-right md:flex-none md:w-[5.5rem]">
                    @if (offer.prices.specialPrice) {
                      <span class="text-orange-600 font-medium whitespace-nowrap">{{ offer.prices.specialPrice | number:'1.0-0' }} ₽</span>
                    } @else {
                      <span class="font-semibold whitespace-nowrap">{{ offer.prices.price | number:'1.0-0' }} ₽</span>
                    }
                  </div>
                  <div class="flex flex-1 min-w-0 items-center justify-end shrink-0 md:flex-none md:w-[8rem]">
                    <app-add-to-basket-button
                      [isInCart]="!!offer.basketItem"
                      [quantityInCart]="offer.basketItem?.quantity ?? 0"
                      [multiplicity]="offer.multyQty ?? 1"
                      [rest]="offer.rest"
                      (addToBasket)="handleAddToBasket(offer, $event)"
                      (removeFromBasket)="handleRemoveFromBasket(offer)"
                    />
                  </div>
                </div>
              }
              @if (item.hiddenCount > 0) {
                <div class="absolute left-auto bottom-[-16px] right-2.5 z-10 pointer-events-auto -mb-px  bg-white">
                  <button
                    type="button"
                    class="p-button p-button-text p-button-sm"
                    (click)="toggleGroupExpanded(item.index)"
                  >
                    {{ item.isExpanded ? 'Скрыть' : 'Показать ещё ' + item.hiddenCount }}
                  </button>
                </div>
              }
            </div>
          }
        </div>
      }
      @if (!offersLoading() && filteredOffers().length > 0 && onlyInStock() && offers().length > filteredOffers().length) {
        <p class="text-sm text-gray-500 mt-3">{{ offers().length - filteredOffers().length }} предложений скрыто фильтрами</p>
      }
    </div>
  `,
})
export class OfferOffersPanelComponent {
  readonly offers = input.required<OfferCalculated[]>();
  readonly offersLoading = input<boolean>(false);
  readonly headerTitle = input<string>('Предложения');
  readonly showBackButton = input<boolean>(false);
  /** Фото товара — миниатюры выводятся в заголовке группы (режим «По бренду»). */
  readonly productImages = input<ProductImageThumb[]>([]);
  /** По productId — флаги «Комплект» / «В комплекте» (режим группировки). Товар может быть и тем и другим. */
  readonly kitBadgeByProductId = input<Record<number, KitBadgeFlags>>({});

  readonly back = output<void>();
  /** Клик по бейджу «Комплект» / «В комплекте» — открыть модалку с отфильтрованными комплектами. */
  readonly badgeClick = output<{ productId: number }>();
  /** Открыть модалку каталогов для товара (productId). Только в режиме группировки при inCatalogs. */
  readonly openCatalog = output<number>();
  /** quantity — выбранное пользователем количество при добавлении; avia — тип доставки (true = авиа). */
  readonly addToBasket = output<{ offer: OfferCalculated; quantity: number; avia: boolean }>();
  readonly removeFromBasket = output<OfferCalculated>();

  readonly onlyInStock = signal(false);
  readonly viewMode = signal<OfferViewMode>('groupedByBrand');
  /** Развёрнутые группы по индексу: expandedByIndex[i] === true — группа i развёрнута. */
  readonly expandedByIndex = signal<boolean[]>([]);
  /** Выбор доставки по offerId: true = авиа, false = авто. По умолчанию авто. */
  readonly deliveryChoiceByOfferId = signal<Map<number, boolean>>(new Map());

  /** Для двустороннего связывания с p-toggleSwitch (нужна мутабельная переменная). */
  onlyInStockValue = false;
  /** Для p-selectButton. */
  viewModeValue: OfferViewMode = 'groupedByBrand';

  readonly viewModeOptions: { label: string; value: OfferViewMode }[] = [
    { label: 'Список', value: 'list' },
    { label: 'По бренду', value: 'groupedByBrand' },
  ];

  /** Отфильтрованные офферы: при «только в наличии» — только с delivery.srok === 0. */
  readonly filteredOffers = computed(() => {
    const list = this.offers();
    const inStock = this.onlyInStock();
    if (!inStock) return list;
    return list.filter(o => (o.delivery?.srok ?? -1) === 0);
  });

  /** Группировка по productId (бренд + артикул): группы сортируются по лучшему офферу, внутри группы — по сроку и цене. */
  readonly groupedByBrand = computed((): BrandGroup[] => {
    const list = this.filteredOffers();
    const groups: Record<number, OfferCalculated[]> = {};
    list.forEach(offer => {
      const pid = offer.productId;
      if (!groups[pid]) groups[pid] = [];
      groups[pid].push(offer);
    });

    const sortOffers = (a: OfferCalculated, b: OfferCalculated) => {
      const srokA = a.delivery?.srok ?? Number.MAX_SAFE_INTEGER;
      const srokB = b.delivery?.srok ?? Number.MAX_SAFE_INTEGER;
      if (srokA !== srokB) return srokA - srokB;
      const priceA = a.prices?.price ?? Number.MAX_SAFE_INTEGER;
      const priceB = b.prices?.price ?? Number.MAX_SAFE_INTEGER;
      return priceA - priceB;
    };

    Object.values(groups).forEach(offers => offers.sort(sortOffers));

    const result: BrandGroup[] = Object.entries(groups).map(([productIdStr, offers]) => {
      const productId = Number(productIdStr);
      const first = offers[0];
      return { productId, brand: first?.brand ?? '', oem: first?.oem ?? '', offers };
    });

    result.sort((a, b) => {
      const bestA = a.offers[0];
      const bestB = b.offers[0];
      return sortOffers(bestA, bestB);
    });

    return result;
  });

  /** Группы с видимыми офферами и флагом развёрнутости (ключ по индексу — каждая группа независима). */
  readonly groupsWithVisible = computed(() => {
    const groups = this.groupedByBrand();
    const expandedArr = this.expandedByIndex();
    return groups.map((group, index) => {
      const isExpanded = expandedArr[index] === true;
      const visibleOffers = isExpanded ? group.offers : this.getTopOffers(group);
      const hiddenCount = group.offers.length - this.getTopOffers(group).length;
      return { group, index, visibleOffers, isExpanded, hiddenCount };
    });
  });

  /** В каждой группе: самое быстрое (мин. срок) и самое дешёвое (мин. цена); если один и тот же оффер — один. */
  getTopOffers(group: BrandGroup): OfferCalculated[] {
    const offers = group.offers;
    if (offers.length === 0) return [];
    const fastest = offers.reduce((best, o) =>
      (o.delivery?.srok ?? 999) < (best.delivery?.srok ?? 999) ? o : best
    );
    const cheapest = offers.reduce((best, o) =>
      (o.prices?.price ?? 999) < (best.prices?.price ?? 999) ? o : best
    );
    if (fastest.id === cheapest.id) return [fastest];
    return [fastest, cheapest];
  }

  /** Изображения для группы: только с совпадающим productId. */
  getImagesForGroup(productId: number): ProductImageThumb[] {
    return this.productImages().filter(img => img.productId === productId);
  }

  /** Флаги комплекта для productId в режиме группировки (оба могут быть true). */
  getKitBadge(productId: number): KitBadgeFlags | undefined {
    const flags = this.kitBadgeByProductId()[productId];
    if (!flags || (!flags.isKit && !flags.isInKit)) return undefined;
    return flags;
  }

  /** Используется только вне grouped-режима; в grouped-режиме состояние берётся из groupsWithVisible (по индексу). */
  isGroupExpanded(_group: BrandGroup): boolean {
    return false;
  }

  getVisibleOffersForGroup(group: BrandGroup): OfferCalculated[] {
    if (this.isGroupExpanded(group)) return group.offers;
    return this.getTopOffers(group);
  }

  getHiddenCount(group: BrandGroup): number {
    return group.offers.length - this.getTopOffers(group).length;
  }

  toggleGroupExpanded(index: number): void {
    this.expandedByIndex.update(arr => {
      const next = arr.slice();
      while (next.length <= index) next.push(false);
      next[index] = !next[index];
      return next;
    });
  }

  onOnlyInStockChange(value: boolean): void {
    this.onlyInStock.set(value);
  }

  onViewModeChange(value: OfferViewMode): void {
    this.viewMode.set(value);
  }

  /** Есть ли у группы товар в каталогах (по любому офферу группы). */
  isGroupInCatalogs(group: BrandGroup): boolean {
    return group.offers.some(o => o.inCatalogs === true);
  }

  /** Есть ли у оффера авиа-доставка (aviaSrok=0 считаем «авиа нет»). */
  hasAvia(offer: OfferCalculated): boolean {
    const d = offer.delivery;
    return (d?.aviaSrok != null && (d.aviaSrok as number) > 0) || (d?.aviaPrice != null && (d.aviaPrice as number) > 0);
  }

  /** Показывать переключатель авто/авиа: только если есть авиа и авто не 0 дней (не «в наличии»). */
  showDeliverySwitcher(offer: OfferCalculated): boolean {
    const srok = offer.delivery?.srok ?? -1;
    return this.hasAvia(offer) && srok !== 0;
  }

  /** Текущий выбор доставки: из корзины или из локального выбора (по умолчанию авто). */
  getDeliveryAvia(offer: OfferCalculated): boolean {
    if (offer.basketItem?.avia != null) return !!offer.basketItem.avia;
    return this.deliveryChoiceByOfferId().get(offer.id) ?? false;
  }

  setDeliveryAvia(offerId: number, avia: boolean): void {
    const next = new Map(this.deliveryChoiceByOfferId());
    next.set(offerId, avia);
    this.deliveryChoiceByOfferId.set(next);
  }

  /** Текст срока: при srok === 0 — «в наличии», иначе «X дн.» (с учётом выбора авиа/авто). */
  getDeliveryTerm(offer: OfferCalculated): string {
    const useAvia = this.getDeliveryAvia(offer);
    const d = offer.delivery;
    const srok = useAvia && d?.aviaSrok != null ? (d.aviaSrok as number) : (d?.srok ?? -1);
    return srok === 0 ? 'в наличии' : `${srok} дн.`;
  }

  /** Оффер в наличии (срок авто = 0). */
  isInStock(offer: OfferCalculated): boolean {
    return (offer.delivery?.srok ?? -1) === 0;
  }

  /** Срок для авто (для отображения в switcher). */
  getAutoTerm(offer: OfferCalculated): string {
    const srok = offer.delivery?.srok ?? -1;
    return srok === 0 ? 'в наличии' : `${srok} дн.`;
  }

  /** Срок для авиа (для отображения в switcher). */
  getAviaTerm(offer: OfferCalculated): string {
    const s = offer.delivery?.aviaSrok;
    if (s == null) return '—';
    return s === 0 ? 'в наличии' : `${s} дн.`;
  }

  /** Опции переключателя доставки: иконка + срок для авто и авиа. */
  getDeliverySwitcherOptions(offer: OfferCalculated): { value: boolean; icon: string; term: string }[] {
    return [
      { value: false, icon: 'pi pi-truck', term: this.getAutoTerm(offer) },
      { value: true, icon: 'pi pi-send', term: this.getAviaTerm(offer) },
    ];
  }

  handleAddToBasket(offer: OfferCalculated, quantity: number): void {
    this.addToBasket.emit({ offer, quantity, avia: this.getDeliveryAvia(offer) });
  }

  handleRemoveFromBasket(offer: OfferCalculated): void {
    console.log('[NEW] OfferOffersPanel — Удалить клик, offerId:', offer?.id);
    this.removeFromBasket.emit(offer);
  }
}
