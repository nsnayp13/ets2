import { Component, input, output, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';

/**
 * Композитная кнопка «В корзину» с вводом количества — один анимированный свитчер.
 * - Не в корзине: input (кол-во) + иконка. Допустимые количества: кратно multiplicity
 *   (полные наборы) и, если остаток не сходится в полные наборы, весь rest (недокомплект).
 *   Пример: mult=2, rest=3 → 2 или 3; mult=2, rest=1 → 1.
 * - В корзине: иконка + кол-во (клик = удалить). Редактирования кол-ва нет.
 */
@Component({
  selector: 'app-add-to-basket-button',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule],
  template: `
    <div
      class="add-to-basket-hover-zone"
      [class.opacity-70]="disabled() && !isInCart()"
      [class.cursor-not-allowed]="disabled() && !isInCart()"
    >
      <div
        class="add-to-basket-toggle"
        [class.bg-ets-red]="isInCart()"
        (click)="isInCart() && removeFromBasket.emit()"
      >
      @if (!isInCart()) {
        <button
          type="button"
          class="basket-step-btn basket-step-btn--minus"
          [disabled]="disabled() || atMinQuantity()"
          [attr.aria-label]="'Уменьшить количество'"
          (click)="stepDown($event)"
        >
          <span class="basket-step-btn__glyph">−</span>
        </button>
        <button
          type="button"
          class="basket-step-btn basket-step-btn--plus"
          [disabled]="disabled() || atMaxQuantity()"
          [attr.aria-label]="'Увеличить количество'"
          (click)="stepUp($event)"
        >
          <span class="basket-step-btn__glyph">+</span>
        </button>
      }
      <input
        type="number"
        class="basket-qty-input"
        [class.basket-qty-input--in-cart]="isInCart()"
        [style.background]="isInCart() ? 'transparent' : ''"
        [min]="minQuantity()"
        [max]="maxQuantity()"
        [step]="1"
        [(ngModel)]="inputQuantity"
        (ngModelChange)="onQuantityChange($event)"
        (blur)="onQuantityBlur()"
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
    </div>
  `,
  styles: [
    `
      /* padding увеличивает зону :hover (кнопки вне плашки), margin с тем же модулем
         компенсирует — в вёрстке займёт ровно ширину плашки, без отступа соседям */
      .add-to-basket-hover-zone {
        position: relative;
        display: inline-block;
        padding: 2px 24px;
        margin: -2px -24px;
        box-sizing: content-box;
        vertical-align: middle;
      }
      .add-to-basket-toggle {
        height: 34px;
        position: relative;
        background-color: #e5eaf1;
        border-radius: 20px;
        width: 65px;
        padding: 4px;
        transition: background-color 0.2s ease;
        overflow: visible;
      }
      .basket-step-btn {
        position: absolute;
        top: 50%;
        z-index: 120;
        width: 18px;
        height: 18px;
        min-width: 18px;
        min-height: 18px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        background: #22262d;
        color: #fff;
        cursor: pointer;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, background-color 0.2s ease;
      }
      .basket-step-btn__glyph {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        font-size: 11px;
        line-height: 0;
        font-weight: 600;
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      .basket-step-btn--minus {
        left: 0;
        transform: translate(calc(-100% - 4px), -50%);
      }
      .basket-step-btn--plus {
        right: 0;
        transform: translate(calc(100% + 4px), -50%);
      }
      .add-to-basket-hover-zone:hover .basket-step-btn:not(:disabled),
      .add-to-basket-hover-zone:focus-within .basket-step-btn:not(:disabled) {
        opacity: 1;
        pointer-events: auto;
      }
      .basket-step-btn:disabled {
        cursor: not-allowed;
      }
      .add-to-basket-hover-zone:hover .basket-step-btn:disabled,
      .add-to-basket-hover-zone:focus-within .basket-step-btn:disabled {
        opacity: 0.4;
        pointer-events: none;
      }
      .basket-step-btn:hover:not(:disabled) {
        background: #0f1114;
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
        display: flex;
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
        font-size: 16px;
        line-height: 28px;
        width: 100%;
        height: 100%;
        margin: 0;
        display: block;
        text-align: center;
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

  /**
   * Упорядоченный список разрешённых количеств: k·mult <= rest и (при нечётном остатке) rest.
   */
  readonly validQuantitiesSorted = computed(() => {
    const mult = Math.max(1, Math.floor(this.multiplicity()));
    const R = Math.max(0, Math.floor(this.rest()));
    if (R <= 0) return [] as number[];
    const s = new Set<number>();
    for (let k = 1; k * mult <= R; k++) {
      s.add(k * mult);
    }
    s.add(R);
    return [...s].filter((q) => q >= 1).sort((a, b) => a - b);
  });

  /** Минимум заказа: при rest < mult — только rest, иначе mult */
  readonly minQuantity = computed(() => {
    const v = this.validQuantitiesSorted();
    return v.length ? v[0] : 1;
  });

  /** Макс. = остаток (и это последняя валидная отметка, в т.ч. недокомплект) */
  readonly maxQuantity = computed(() => {
    const v = this.validQuantitiesSorted();
    if (v.length) return v[v.length - 1];
    return Math.max(0, this.rest());
  });

  /** Стартовое: минимально возможное валидное */
  readonly defaultQuantity = computed(() => {
    const v = this.validQuantitiesSorted();
    return v.length ? v[0] : 1;
  });

  /**
   * Значение в поле: число или null пока стёрли (на blur — нормализуем в кратное min..max).
   */
  inputQuantity: number | null = 1;

  constructor() {
    effect(() => {
      if (!this.isInCart()) {
        this.inputQuantity = this.defaultQuantity();
      }
    });
  }

  /**
   * Подставляет ближайшее валидное: не больше max, не меньше min по порядку в validQuantities.
   * Промежуточное (например 3 при 2+5) — к меньшей валидной, если 3 < min — к min.
   */
  private normalizeQuantity(value: number): number {
    const valids = this.validQuantitiesSorted();
    if (valids.length === 0) return this.minQuantity();
    const minQ = valids[0];
    const maxQ = valids[valids.length - 1];
    if (!Number.isFinite(value) || value <= 0) return minQ;
    const v = Math.trunc(value);
    if (v < minQ) return minQ;
    if (v > maxQ) return maxQ;
    if (valids.includes(v)) return v;
    const le = valids.filter((q) => q <= v);
    if (le.length > 0) return le[le.length - 1]!;
    return valids.find((q) => q >= v) ?? minQ;
  }

  /** Текущее количество для кнопок ± и min/max (пока null — как min) */
  private currentQtyOrMin(): number {
    const n = this.inputQuantity;
    if (n == null || !Number.isFinite(n) || n <= 0) return this.minQuantity();
    return n;
  }

  /**
   * Пока вводим — не округляем (иначе нельзя набрать много цифр);
   * пустая строка → null, потом onQuantityBlur() подставит кратное.
   */
  onQuantityChange(value: number | string | null): void {
    if (value === null || value === undefined) {
      this.inputQuantity = null;
      return;
    }
    if (typeof value === 'string') {
      const t = value.trim();
      if (t === '') {
        this.inputQuantity = null;
        return;
      }
      const n = Number.parseInt(t, 10);
      if (!Number.isFinite(n)) {
        this.inputQuantity = null;
        return;
      }
      this.inputQuantity = n;
      return;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      this.inputQuantity = Math.trunc(value);
    }
  }

  /** Уход с поля: всегда приводим к кратности, min, max; пусто/0/мусор → min. */
  onQuantityBlur(): void {
    if (this.isInCart() || this.disabled()) return;
    const n = this.inputQuantity;
    const raw =
      n != null && Number.isFinite(n) && n > 0 ? n : 0;
    this.inputQuantity = this.normalizeQuantity(raw);
  }

  onAddClick(): void {
    const qty = this.normalizeQuantity(this.currentQtyOrMin());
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

  atMinQuantity(): boolean {
    const v = this.validQuantitiesSorted();
    if (v.length === 0) return true;
    const q = this.normalizeQuantity(this.currentQtyOrMin());
    return q === v[0];
  }

  atMaxQuantity(): boolean {
    const v = this.validQuantitiesSorted();
    if (v.length === 0) return true;
    const q = this.normalizeQuantity(this.currentQtyOrMin());
    return q === v[v.length - 1];
  }

  stepUp(event: Event): void {
    event.stopPropagation();
    if (this.disabled() || this.isInCart()) return;
    const v = this.validQuantitiesSorted();
    if (v.length < 2) return;
    const q = this.normalizeQuantity(this.currentQtyOrMin());
    const i = v.indexOf(q);
    if (i < 0) {
      this.inputQuantity = v[0]!;
    } else if (i < v.length - 1) {
      this.inputQuantity = v[i + 1]!;
    }
  }

  stepDown(event: Event): void {
    event.stopPropagation();
    if (this.disabled() || this.isInCart()) return;
    const v = this.validQuantitiesSorted();
    if (v.length < 2) return;
    const q = this.normalizeQuantity(this.currentQtyOrMin());
    const i = v.indexOf(q);
    if (i < 0) {
      this.inputQuantity = v[0]!;
    } else if (i > 0) {
      this.inputQuantity = v[i - 1]!;
    }
  }
}
