import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Kit, KitWithQnt } from '@common/back-gql/graphql';
import { AccordionModule } from 'primeng/accordion';

/** Данные для кнопки «Основной товар». */
export interface MainProductLabel {
  brand: string | null;
  oem: string | null;
}

/**
 * Панель комплектов: кнопка «Основной товар» + accordion PrimeNG,
 * каждый комплект — одна панель (по умолчанию закрыта).
 */
@Component({
  selector: 'app-offer-kits-panel',
  standalone: true,
  imports: [CommonModule, AccordionModule],
  template: `
    <div class="w-64 shrink-0">
      <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Комплекты</h3>

      <!-- Кнопка «Основной товар» -->
      <button
        class="w-full text-left px-3 py-2.5 rounded-lg text-sm mb-3 transition-colors cursor-pointer"
        [class.bg-blue-50]="isMainProduct()"
        [class.text-blue-700]="isMainProduct()"
        [class.font-medium]="isMainProduct()"
        [class.hover:bg-gray-50]="!isMainProduct()"
        (click)="resetToMainProduct.emit()"
      >
        {{ mainProduct().brand }} {{ mainProduct().oem }}
        <span class="text-xs text-gray-400 ml-1">(основной)</span>
      </button>

      <!-- Accordion: каждый комплект — панель, по умолчанию закрыта -->
      <p-accordion [value]="null">
        @for (kit of kits(); track kit.id) {
          <p-accordion-panel [value]="kit.id">
            <p-accordion-header>
              <div class="truncate text-left">{{ kit.brand }} {{ kit.oem }}</div>
              @if (kit.name) {
                <div class="text-xs text-gray-400 truncate mt-0.5">{{ kit.name }}</div>
              }
            </p-accordion-header>
            <p-accordion-content>
              <div class="flex flex-col gap-1 pt-1">
                <!-- Выбор всего комплекта -->
                <button
                  class="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer"
                  [class.bg-blue-50]="selectedKit()?.id === kit.id && !selectedKitItem()"
                  [class.text-blue-700]="selectedKit()?.id === kit.id && !selectedKitItem()"
                  [class.font-medium]="selectedKit()?.id === kit.id && !selectedKitItem()"
                  [class.hover:bg-gray-50]="!(selectedKit()?.id === kit.id && !selectedKitItem())"
                  (click)="selectKit.emit(kit)"
                >
                  Весь комплект
                </button>
                <!-- Элементы комплекта -->
                @if (kit.items?.length) {
                  <div class="border-l-2 border-gray-200 pl-2 ml-1 flex flex-col gap-0.5">
                    @for (item of kit.items; track item.id) {
                      <button
                        class="w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer"
                        [class.bg-blue-50]="selectedKitItem()?.id === item.id"
                        [class.text-blue-700]="selectedKitItem()?.id === item.id"
                        [class.font-medium]="selectedKitItem()?.id === item.id"
                        [class.hover:bg-gray-50]="selectedKitItem()?.id !== item.id"
                        (click)="selectKitItem.emit(item)"
                      >
                        <div class="truncate">{{ item.brand }} {{ item.oem }}</div>
                        <div class="flex items-center gap-2 mt-0.5">
                          @if (item.name) {
                            <span class="text-gray-400 truncate">{{ item.name }}</span>
                          }
                          <span class="text-gray-300 shrink-0">×{{ item.qty }}</span>
                        </div>
                      </button>
                    }
                  </div>
                }
              </div>
            </p-accordion-content>
          </p-accordion-panel>
        }
      </p-accordion>
    </div>
  `,
})
export class OfferKitsPanelComponent {
  readonly kits = input.required<Kit[]>();
  readonly mainProduct = input.required<MainProductLabel>();
  readonly selectedKit = input<Kit | null>(null);
  readonly selectedKitItem = input<KitWithQnt | null>(null);
  readonly isMainProduct = input<boolean>(false);

  readonly selectKit = output<Kit>();
  readonly selectKitItem = output<KitWithQnt>();
  readonly resetToMainProduct = output<void>();
}
