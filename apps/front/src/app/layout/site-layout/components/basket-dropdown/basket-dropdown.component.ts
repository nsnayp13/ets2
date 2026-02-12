import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BasketModel } from '@common/back-gql/graphql';
import { BasketStore } from '../../stores';

/**
 * BasketDropdown — двойная кнопка корзины в header.
 *
 * Левая часть: название активной корзины + кол-во → клик = переход на /layout/baskets
 * Правая часть: стрелка → открывает dropdown со списком корзин
 * Внизу dropdown: кнопка "Добавить корзину" → input + сохранить
 */
@Component({
  selector: 'app-basket-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="relative flex items-stretch">
      <!-- Левая часть: название + клик → страница корзин -->
      <a
        routerLink="/layout/baskets"
        class="flex items-center gap-1.5 px-3 py-1.5 text-sm no-underline text-gray-800 border border-gray-300 rounded-l-md border-r-0 hover:bg-gray-50 transition-colors"
      >
        <span class="text-base">🛒</span>
        <span class="font-medium max-w-[120px] truncate">{{ basketStore.activeBasketTitle() }}</span>
        <span class="text-xs text-gray-500">({{ basketStore.totalItems() }})</span>
      </a>

      <!-- Правая часть: стрелка → dropdown -->
      <button
        class="flex items-center px-2 border border-gray-300 rounded-r-md bg-white hover:bg-gray-50 transition-colors cursor-pointer"
        (click)="toggleDropdown()"
      >
        <span class="text-[10px] text-gray-500 leading-none">{{ open() ? '▲' : '▼' }}</span>
      </button>

      <!-- Dropdown -->
      @if (open()) {
        <div class="absolute top-full right-0 mt-1 min-w-[280px] bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-[360px] overflow-y-auto">

          <!-- Список корзин -->
          @for (basket of basketStore.baskets(); track basket.id) {
            <div
              class="flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors"
              [class.bg-blue-50]="basket.id === basketStore.activeBasketId()"
              [class.hover:bg-blue-100]="basket.id === basketStore.activeBasketId()"
              (click)="onSelect(basket)"
            >
              <span class="font-medium flex-1 truncate">{{ basket.title }}</span>
              <span class="text-xs text-gray-500 whitespace-nowrap">{{ basket.offers?.length ?? 0 }} шт. · {{ basket.sum | number:'1.0-0' }} ₽</span>
              @if (basket.id === basketStore.activeBasketId()) {
                <span class="text-blue-600 font-semibold text-sm">✓</span>
              }
            </div>
          }

          <!-- Разделитель -->
          <div class="border-t border-gray-200"></div>

          <!-- Добавить корзину -->
          @if (!creating()) {
            <button
              class="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
              (click)="startCreating()"
            >
              <span class="text-base leading-none">+</span>
              <span>Добавить корзину</span>
            </button>
          } @else {
            <div class="flex items-center gap-2 px-3 py-2">
              <input
                class="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                type="text"
                placeholder="Название..."
                [ngModel]="newTitle()"
                (ngModelChange)="newTitle.set($event)"
                (keydown.enter)="onCreate()"
                (keydown.escape)="cancelCreating()"
                #newInput
              />
              <button
                class="flex items-center justify-center w-8 h-8 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                [disabled]="saving() || !newTitle().trim()"
                (click)="onCreate()"
                title="Сохранить"
              >
                @if (saving()) {
                  <span class="text-xs">…</span>
                } @else {
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                  </svg>
                }
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class BasketDropdownComponent {
  readonly basketStore = inject(BasketStore);

  readonly open = signal(false);
  readonly creating = signal(false);
  readonly newTitle = signal('');
  readonly saving = signal(false);

  toggleDropdown(): void {
    this.open.update((v) => !v);
    if (!this.open()) {
      this.cancelCreating();
    }
  }

  onSelect(basket: BasketModel): void {
    this.basketStore.selectBasket(basket);
    this.open.set(false);
    this.cancelCreating();
  }

  startCreating(): void {
    this.creating.set(true);
    this.newTitle.set('');
  }

  cancelCreating(): void {
    this.creating.set(false);
    this.newTitle.set('');
    this.saving.set(false);
  }

  async onCreate(): Promise<void> {
    const title = this.newTitle().trim();
    if (!title || this.saving()) return;

    this.saving.set(true);
    try {
      await this.basketStore.createBasket(title);
      this.creating.set(false);
      this.newTitle.set('');
      this.open.set(false);
    } catch (err) {
      console.error('[NEW] BasketDropdown — create error:', err);
    } finally {
      this.saving.set(false);
    }
  }
}
