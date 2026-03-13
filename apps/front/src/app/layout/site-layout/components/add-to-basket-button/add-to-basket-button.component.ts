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
      class="add-to-basket-toggle"
      [class.bg-ets-red]="isInCart()"
      [class.opacity-70]="disabled() && !isInCart()"
      [class.cursor-not-allowed]="disabled() && !isInCart()"
      (click)="isInCart() && removeFromBasket.emit()"
    >
      <input
        type="number"
        class="basket-qty-input"
        [class.basket-qty-input--in-cart]="isInCart()"
        [style.background]="isInCart() ? 'transparent' : ''"
        [min]="minQuantity()"
        [max]="maxQuantity()"
        [step]="multiplicity()"
        [(ngModel)]="inputQuantity"
        (ngModelChange)="onQuantityChange($event)"
        [disabled]="isInCart()"
        (click)="$event.stopPropagation()"
      />
      <span
        class="add-to-basket-icon"
        [class.add-to-basket-icon--in-cart]="isInCart()"
        (click)="onIconClick($event)"
      >
        <i [class]="isInCart() ? 'pi pi-times' : 'pi pi-shopping-cart'"></i>
      </span>
    </div>
  `,
  styles: [
    `
      .add-to-basket-toggle {
        height: 34px;
        position: relative;
        background-color: #e5eaf1;
        border-radius: 20px;
        width: 65px;
        padding: 4px;
        transition: background-color 0.2s ease;
      }
      .add-to-basket-toggle.bg-ets-red {
        background-color: #ccd4e1;
      }
      .basket-qty-input {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        left: 36px;
        width: calc(100% - 40px);
        height: 28px;
        padding: 0;
        margin: 0;
        font-size: 0.8125rem;
        text-align: center;
        border: 0;
        border-radius: 16px;
        color: #000;
        -moz-appearance: textfield;
        transition: left 0.25s ease;
        z-index: 100;
      }
      .basket-qty-input--in-cart {
        left: 4px;
      }
      .basket-qty-input:focus {
        outline: none;
      }
      .basket-qty-input::-webkit-outer-spin-button,
      .basket-qty-input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      .add-to-basket-icon {
        position: absolute;
        top: 50%;
        left: 4px;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        min-width: 28px;
        min-height: 28px;
        border-radius: 50%;
        overflow: hidden;
        flex-shrink: 0;
        background: #22262d;
        cursor: pointer;
        transition: left 0.25s ease, background 0.25s ease;
      }
      .add-to-basket-icon--in-cart {
        /* Числовой left чтобы transition работал (auto не анимируется) */
        left: calc(100% - 4px - 28px);
        background: red;
      }
      .add-to-basket-icon .pi {
        font-size: 14px;
      }
      .add-to-basket-icon:not(.add-to-basket-icon--in-cart) .pi {
        color: #fff;
      }
      .add-to-basket-icon--in-cart .pi {
        color: #fff;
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

  onIconClick($event: Event): void {
    $event.stopPropagation();
    if (this.isInCart()) {
      this.removeFromBasket.emit();
    } else {
      this.onAddClick();
    }
  }
}
