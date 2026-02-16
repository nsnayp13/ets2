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
    <div
      class="basket-switcher"
      [class.basket-switcher--in-cart]="isInCart()"
      [class.basket-switcher--disabled]="disabled() && !isInCart()"
    >
      <!-- Состояние: не в корзине (input + иконка-кнопка) -->
      <div
        class="basket-switcher__state basket-switcher__state--add"
        [class.is-active]="!isInCart()"
      >
        <input
          type="number"
          class="basket-switcher__input"
          [min]="minQuantity()"
          [max]="maxQuantity()"
          [step]="multiplicity()"
          [(ngModel)]="inputQuantity"
          (ngModelChange)="onQuantityChange($event)"
          (click)="$event.stopPropagation()"
        />
        <button
          pButton
          type="button"
          icon="pi pi-shopping-cart"
          class="p-button-sm p-button-text basket-switcher__add-btn"
          [disabled]="disabled()"
          (click)="onAddClick(); $event.stopPropagation()"
        ></button>
      </div>

      <!-- Состояние: в корзине (иконка + число, клик = удалить) -->
      <div
        class="basket-switcher__state basket-switcher__state--in-cart"
        [class.is-active]="isInCart()"
        (click)="removeFromBasket.emit()"
      >
        <i class="pi pi-shopping-cart basket-switcher__icon"></i>
        <span class="basket-switcher__qty">{{ quantityInCart() }}</span>
      </div>
    </div>
  `,
  styles: [
    `
      .basket-switcher {
        --switcher-height: 2rem;
        --switcher-radius: 9999px;
        position: relative;
        display: inline-flex;
        align-items: center;
        width: 7.25rem;
        min-width: 7.25rem;
        height: var(--switcher-height);
        padding: 0 0.25rem;
        border: 1px solid var(--p-input-border-color, #ced4da);
        border-radius: var(--switcher-radius);
        background: var(--p-input-bg, #fff);
        cursor: pointer;
        overflow: hidden;
        transition:
          border-color 0.2s ease,
          box-shadow 0.2s ease,
          background 0.2s ease;
      }

      .basket-switcher:hover:not(.basket-switcher--disabled) {
        border-color: var(--p-primary-color, #3b82f6);
        box-shadow: 0 0 0 1px var(--p-primary-color, #3b82f6);
      }

      .basket-switcher--in-cart {
        border-color: var(--p-primary-color, #3b82f6);
        background: color-mix(in srgb, var(--p-primary-color, #3b82f6) 12%, transparent);
      }

      .basket-switcher--in-cart:hover {
        background: color-mix(in srgb, var(--p-primary-color, #3b82f6) 20%, transparent);
      }

      .basket-switcher--disabled {
        cursor: not-allowed;
        opacity: 0.7;
      }

      .basket-switcher__state {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.35rem;
        padding: 0 0.5rem;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.25s ease;
      }

      .basket-switcher__state.is-active {
        opacity: 1;
        pointer-events: auto;
      }

      .basket-switcher__state--add {
        justify-content: space-between;
      }

      .basket-switcher__input {
        width: 2.5rem;
        height: 1.5rem;
        padding: 0 0.25rem;
        font-size: 0.8125rem;
        text-align: center;
        border: none;
        border-radius: 4px;
        background: transparent;
        -moz-appearance: textfield;
      }

      .basket-switcher__input::-webkit-outer-spin-button,
      .basket-switcher__input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }

      .basket-switcher__input:focus {
        outline: none;
        background: color-mix(in srgb, currentColor 6%, transparent);
      }

      .basket-switcher__add-btn {
        min-width: 1.75rem;
        height: 1.75rem;
        padding: 0;
      }

      .basket-switcher__icon {
        font-size: 0.9rem;
      }

      .basket-switcher__qty {
        font-size: 0.875rem;
        font-weight: 600;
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
