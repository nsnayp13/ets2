import { Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OfferCalculated } from '@common/back-gql/graphql';
import { ButtonModule } from 'primeng/button';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { SelectButtonModule } from 'primeng/selectbutton';
import { AddToBasketButtonComponent } from '../../../components/add-to-basket-button/add-to-basket-button.component';

export type OfferViewMode = 'list' | 'groupedByBrand';

export interface BrandGroup {
  brand: string; 
  offers: OfferCalculated[];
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
  imports: [CommonModule, FormsModule, ButtonModule, ToggleSwitchModule, SelectButtonModule, AddToBasketButtonComponent],
  template: `
    <div class="flex-1 min-w-0 bg-white rounded-2xl p-4 shadow-xl min-h-[600px]">
      <!-- Заголовок: кнопка «Назад» и заголовок на одном уровне -->
      <div class="flex items-center gap-3 mb-3 flex-wrap">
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
        <div class='flex flex-col'>
        <span class="text-lg font-semibold">{{ headerTitle() }}</span>
        <span class="text-sm text-gray-400">
          Найдено {{ offers().length }} предложений
          @if (onlyInStock() && offers().length > filteredOffers().length) {
            , {{ offers().length - filteredOffers().length }} скрыто фильтрами
          }
        </span>             </div>   
       
        <div class="flex items-center gap-3 ml-auto">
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
        <div class="flex flex-col gap-1.5">
          @for (offer of filteredOffers(); track offer.id) {
            <div class="flex items-center justify-between px-4 py-3 border border-gray-200 rounded-lg bg-white">
              <div class="flex items-center gap-3">
                <div>
                  <img
                    [src]="'https://old.etsgroup.ru/img_serv/brands/' + offer.brand + '.png'"
                    [alt]="offer.brand"
                    class="w-[30px] grayscale opacity-80"
                  />
                </div>
                <div class="flex flex-col">
                  <span class="text-sm">{{ offer.brand }}</span>
                  <span class="text-sm font-semibold">{{ offer.oem }}</span>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-xs text-gray-500 min-w-[80px]">{{ offer.pricelist.shortName }}</span>
                <span class="font-semibold">{{ offer.prices.price | number:'1.2-2' }} ₽</span>
                @if (offer.prices.specialPrice) {
                  <span class="text-sm text-orange-600 font-medium">{{ offer.prices.specialPrice | number:'1.2-2' }} ₽</span>
                }
              </div>
              <div class="flex items-center gap-4 text-xs text-gray-500">
                <span>Остаток: {{ offer.rest }}</span>
                <span>{{ offer.delivery.srok }} дн.</span>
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
          @for (group of groupedByBrand(); track group.brand) {
            <div class="flex flex-col gap-1.5">
              <div class="text-sm font-semibold text-gray-600 px-1 flex items-center gap-2">
                <img
                  [src]="'https://old.etsgroup.ru/img_serv/brands/' + group.brand + '.png'"
                  [alt]="group.brand"
                  class="w-5 h-5 grayscale opacity-80"
                />
                {{ group.brand }}
              </div>
              @for (offer of getVisibleOffersForGroup(group); track offer.id) {
                <div class="flex items-center justify-between px-4 py-3 border border-gray-200 rounded-lg bg-white">
                  <div class="flex items-center gap-3">
                    <div class="flex flex-col">
                      <span class="text-sm font-semibold">{{ offer.oem }}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs text-gray-500 min-w-[80px]">{{ offer.pricelist.shortName }}</span>
                    <span class="font-semibold">{{ offer.prices.price | number:'1.2-2' }} ₽</span>
                    @if (offer.prices.specialPrice) {
                      <span class="text-sm text-orange-600 font-medium">{{ offer.prices.specialPrice | number:'1.2-2' }} ₽</span>
                    }
                  </div>
                  <div class="flex items-center gap-4 text-xs text-gray-500">
                    <span>Остаток: {{ offer.rest }}</span>
                    <span>{{ offer.delivery.srok }} дн.</span>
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
              @if (getHiddenCount(group) > 0) {
                <button
                  pButton
                  type="button"
                  [label]="isGroupExpanded(group.brand) ? 'Скрыть' : 'Показать ещё ' + getHiddenCount(group)"
                  class="p-button-text p-button-sm self-end"
                  (click)="toggleGroupExpanded(group.brand)"
                ></button>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class OfferOffersPanelComponent {
  readonly offers = input.required<OfferCalculated[]>();
  readonly offersLoading = input<boolean>(false);
  readonly headerTitle = input<string>('Предложения');
  readonly showBackButton = input<boolean>(false);

  readonly back = output<void>();
  /** quantity — выбранное пользователем количество при добавлении */
  readonly addToBasket = output<{ offer: OfferCalculated; quantity: number }>();
  readonly removeFromBasket = output<OfferCalculated>();

  readonly onlyInStock = signal(false);
  readonly viewMode = signal<OfferViewMode>('groupedByBrand');
  /** Развёрнутые группы по бренду (показать все офферы в группе). */
  readonly expandedGroups = signal<Map<string, boolean>>(new Map());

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

  /** Группировка по бренду (как в offers-list по productId): группы сортируются по лучшему офферу, внутри группы — по сроку и цене. */
  readonly groupedByBrand = computed((): BrandGroup[] => {
    const list = this.filteredOffers();
    const groups: Record<string, OfferCalculated[]> = {};
    list.forEach(offer => {
      const brand = offer.brand ?? '';
      if (!groups[brand]) groups[brand] = [];
      groups[brand].push(offer);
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

    const result: BrandGroup[] = Object.entries(groups).map(([brand, offers]) => ({ brand, offers }));

    result.sort((a, b) => {
      const bestA = a.offers[0];
      const bestB = b.offers[0];
      return sortOffers(bestA, bestB);
    });

    return result;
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

  isGroupExpanded(brand: string): boolean {
    return this.expandedGroups().get(brand) ?? false;
  }

  getVisibleOffersForGroup(group: BrandGroup): OfferCalculated[] {
    if (this.isGroupExpanded(group.brand)) return group.offers;
    return this.getTopOffers(group);
  }

  getHiddenCount(group: BrandGroup): number {
    return group.offers.length - this.getTopOffers(group).length;
  }

  toggleGroupExpanded(brand: string): void {
    const next = new Map(this.expandedGroups());
    next.set(brand, !(next.get(brand) ?? false));
    this.expandedGroups.set(next);
  }

  onOnlyInStockChange(value: boolean): void {
    this.onlyInStock.set(value);
  }

  onViewModeChange(value: OfferViewMode): void {
    this.viewMode.set(value);
  }

  handleAddToBasket(offer: OfferCalculated, quantity: number): void {
    this.addToBasket.emit({ offer, quantity });
  }

  handleRemoveFromBasket(offer: OfferCalculated): void {
    console.log('[NEW] OfferOffersPanel — Удалить клик, offerId:', offer?.id);
    this.removeFromBasket.emit(offer);
  }
}
