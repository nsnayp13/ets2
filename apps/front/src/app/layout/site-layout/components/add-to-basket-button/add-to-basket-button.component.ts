import { Component, input, output, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';

/**
 * Композитная кнопка «В корзину» с вводом количества — один анимированный свитчер.
 * - Не в корзине: input (кол-во) + иконка; кратность и остаток задают min/max.
 * - В корзине: иконка + кол-во (клик = удалить). Редактирования кол-ва нет.
 */
@Component({
  selector: 'app-add-to-basket-button',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule],
  template: `
    @if (isInCart()) {
      <!-- В корзине: кнопка на всё место, клик = удалить -->

 <!-- Не в корзине: input + кнопка «в корзину» -->
 <div
        class="flex items-center justify-between w-[76px]  p-0.5 rounded-lg overflow-hidden transition-all duration-200 bg-ets-red" 

        (click)="removeFromBasket.emit()"
      >
        <input
        disabled
          type="number"
          class="basket-qty-input w-10 h-7 px-1 text-[0.8125rem] text-center border-0 rounded-lg bg-ets-gray-500 text-black focus:outline-none"
          [(ngModel)]="inputQuantity"
  
        
        />
     
        <i class="pi pi-times  px-2 text-white"  style='font-size:14px'></i>
      </div>

      <!-- <button
        type="button"
        class="inline-flex items-center justify-center gap-1.5 w-[76px] h-8 px-2 rounded-lg cursor-pointer transition-all duration-200 text-ets-red bg-ets-dark-gray"
        (click)="removeFromBasket.emit()"
      >
        <span class="text-sm">{{ quantityInCart() }}</span>
        <i class="pi pi-times " style='font-size:14px'></i>
      </button> -->
    } @else {
      <!-- Не в корзине: input + кнопка «в корзину» -->
      <div
        class="flex items-center justify-between w-[76px]  p-0.5 rounded-lg overflow-hidden transition-all duration-200  p-button-secondary" 
        [class.opacity-70]="disabled()"
        [class.cursor-not-allowed]="disabled()"
      >
        <input
          type="number"
          class="basket-qty-input w-10 h-7 px-1 text-[0.8125rem] text-center border-0 rounded-lg bg-white text-black focus:outline-none"
          [min]="minQuantity()"
          [max]="maxQuantity()"
          [step]="multiplicity()"
          [(ngModel)]="inputQuantity"
          (ngModelChange)="onQuantityChange($event)"
          (click)="$event.stopPropagation()"
        />
     
        <i class="pi pi-shopping-cart  px-2 text-ets-red"  style='font-size:14px' (click)="onAddClick(); $event.stopPropagation()"></i>
      </div>
    }
  `,
  styles: [
    `
      .basket-qty-input {
        -moz-appearance: textfield;
      }
      .basket-qty-input::-webkit-outer-spin-button,
      .basket-qty-input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
    `,
  ],
})
export class AddToBasketButtonComponent {
  /** Товар уже в корзине */
  readonly isInCart = input<boolean>(false);
  /** Количество в корзине (когда isInCart) */
  readonly quantityInCart = input<number>(0);
  /** Кратность продажи (мин. кол-во), по умолчанию 1 */
  readonly multiplicity = input<number>(1);
  /** Остаток на складе (макс. доступно) */
  readonly rest = input<number>(999999);
  readonly disabled = input<boolean>(false);

  readonly addToBasket = output<number>();
  readonly removeFromBasket = output<void>();

  /** Минимальное значение для input = кратность (не меньше 1) */
  readonly minQuantity = computed(() => Math.max(1, this.multiplicity()));

  /** Максимальное значение = остаток */
  readonly maxQuantity = computed(() => Math.max(1, this.rest()));

  /** Значение по умолчанию: кратность (или 1), но не больше остатка. Логика как в etsgroup9. */
  readonly defaultQuantity = computed(() => {
    const mult = this.multiplicity();
    const max = this.maxQuantity();
    const min = this.minQuantity();
    const base = Math.max(mult, 1);
    return Math.min(Math.max(base, min), max);
  });

  /** Текущее значение в поле ввода (для режима «не в корзине») */
  inputQuantity = 1;

  constructor() {
    effect(() => {
      if (!this.isInCart()) {
        this.inputQuantity = this.defaultQuantity();
      }
    });
  }

  /**
   * Нормализация количества по кратности и остатку (логика из etsgroup9 offer-item):
   * - значение должно быть кратно multiplicity;
   * - не больше остатка (rest);
   * - не меньше multiplicity (или 1).
   */
  private normalizeQuantity(value: number): number {
    const mult = this.multiplicity();
    const max = this.maxQuantity();
    const min = this.minQuantity();
    if (!Number.isFinite(value) || value <= 0) return min;
    let normalized: number;
    if (mult > 1) {
      const ost = value % mult;
      normalized = ost > 0 ? value + (mult - ost) : value; // округление вверх до кратного
    } else {
      normalized = value;
    }
    return Math.min(Math.max(normalized, min), max);
  }

  onQuantityChange(value: number | string): void {
    const n = typeof value === 'string' ? parseInt(value, 10) : value;
    if (!Number.isFinite(n)) return;
    this.inputQuantity = this.normalizeQuantity(n);
  }

  onAddClick(): void {
    const qty = this.normalizeQuantity(this.inputQuantity);
    this.inputQuantity = qty;
    this.addToBasket.emit(qty);
  }
}
