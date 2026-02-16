import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Kit, KitWithQnt, StockType } from '@common/back-gql/graphql';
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
  styles: [
    `:host ::ng-deep .p-accordioncontent-content { padding: 0; }`,
    `:host ::ng-deep .p-accordionheader { padding: 0.375rem 0.5rem; }`,
  ],
  template: `
    <div class="w-64 shrink-0">
      <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Комплекты</h3>

      <!-- Клик по тексту заголовка — выбор комплекта; клик по стрелке — открыть/закрыть панель -->
      <p-accordion [value]="null">
        @for (kit of kits(); track kit.id) {
          <p-accordion-panel [value]="kit.id">
            <p-accordion-header>
              <div
                class="flex flex-col w-full min-w-0 cursor-pointer"
                (click)="$event.stopPropagation(); selectKit.emit(kit)"
              >
                <span class="flex items-center gap-2 w-full min-w-0 text-sm truncate">
                  <i
                    class="fas fa-circle text-[10px] shrink-0"
                    [ngClass]="isInStock(kit.stockType) ? 'text-green-500' : 'text-red-500'"
                    title="{{ isInStock(kit.stockType) ? 'В наличии' : 'Нет в наличии' }}"
                  ></i>
                  <span class="truncate">{{ kit.brand }} {{ kit.oem }}</span>
                </span>
                @if (kit.name) {
                  <span class="text-xs text-gray-400 truncate mt-0.5 block">{{ kit.name }}</span>
                }
              </div>
            </p-accordion-header>
            <p-accordion-content>
              <div class="flex flex-col gap-1">
                <!-- Элементы комплекта -->
                @if (kit.items?.length) {
                  <div class="flex flex-col gap-0.5">
                    @for (item of kit.items; track item.id) {
                      <button
                        class="w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer flex items-start gap-2"
                        [class.bg-blue-50]="selectedKitItem()?.id === item.id"
                        [class.text-blue-700]="selectedKitItem()?.id === item.id"
                        [class.font-medium]="selectedKitItem()?.id === item.id"
                        [class.hover:bg-gray-50]="selectedKitItem()?.id !== item.id"
                        (click)="selectKitItem.emit(item)"
                      >
                        <i
                          class="fas fa-circle text-[10px] shrink-0 mt-1"
                          [ngClass]="isInStock(item.stockType) ? 'text-green-500' : 'text-red-500'"
                          title="{{ isInStock(item.stockType) ? 'В наличии' : 'Нет в наличии' }}"
                       ></i>
                        <div class="min-w-0 flex-1">
                          <div class="truncate">{{ item.brand }} {{ item.oem }}</div>
                          <div class="flex items-center gap-2 mt-0.5">
                            @if (item.name) {
                              <span class="text-gray-400 truncate">{{ item.name }}</span>
                            }
                            <span class="text-gray-300 shrink-0">×{{ item.qty }}</span>
                          </div>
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

  /** Признак «в наличии» по stockType (зелёный круг). */
  protected isInStock(stockType: StockType | null | undefined): boolean {
    return stockType === StockType.ProductInStock || stockType === StockType.CrossInStock;
  }

}
