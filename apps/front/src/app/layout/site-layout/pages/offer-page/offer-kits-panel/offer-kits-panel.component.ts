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
    `:host h3 { font-family: 'Exo 2', sans-serif; }`,
    `:host ::ng-deep .p-accordioncontent-content { padding: 0; background: transparent; }`,
    `:host ::ng-deep .p-accordioncontent { background: transparent; }`,
    `:host ::ng-deep .p-accordionheader { padding: 0.375rem 0.5rem; background: transparent; }`,
    `:host ::ng-deep .p-accordion,
    :host ::ng-deep .p-accordionpanel { background: transparent; }`,
  ],
  template: `
    <div class="min-w-0 max-w-full" [class.w-64]="!fullWidth()" [class.shrink-0]="!fullWidth()" [class.w-full]="fullWidth()">
      @if (showTitle()) {
        <h3 class="text-2xl font-black tracking-tight text-[#22262d]">Комплекты</h3>
        <div class="mt-3 h-1 w-14 rounded-full bg-[#e30613] mb-4"></div>
      }

      <!-- Клик по тексту заголовка — выбор комплекта; клик по стрелке — открыть/закрыть панель -->
      <p-accordion [value]="null">
        @for (kit of kits(); track kit.id) {
          <p-accordion-panel [value]="kit.id">
            <p-accordion-header>
              <div
                class="flex flex-col w-full min-w-0 cursor-pointer rounded"
                (click)="$event.stopPropagation(); selectKit.emit(kit)"
              >
                <span class="flex items-center gap-2 w-full min-w-0 text-sm flex-wrap">
                  <i
                    class="fas fa-circle text-[10px] shrink-0"
                    [ngClass]="isInStock(kit.stockType) ? 'text-green-500' : 'text-red-500'"
                    title="{{ isInStock(kit.stockType) ? 'В наличии' : 'Нет в наличии' }}"
                  ></i>
                  <span
                    class="min-w-0 truncate text-sm rounded px-0.5 -mx-0.5 inline"
                    [class.bg-yellow-200]="isKitHighlighted(kit)"
                  >
                    <span class="font-semibold">{{ kit.brand }}</span> {{ kit.oem }}
                  </span>
                  @if (isHighlightInKitItems(kit)) {
                    <span class="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 whitespace-nowrap">Входит в состав</span>
                  }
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
                        [class.bg-blue-50]="!isItemHighlighted(item.id) && selectedKitItem()?.id === item.id"
                        [class.text-blue-700]="selectedKitItem()?.id === item.id"
                        [class.font-medium]="selectedKitItem()?.id === item.id || isItemHighlighted(item.id)"
                        [class.hover:bg-gray-50]="selectedKitItem()?.id !== item.id && !isItemHighlighted(item.id)"
                        (click)="selectKitItem.emit(item)"
                      >
                        <i
                          class="fas fa-circle text-[10px] shrink-0 mt-1"
                          [ngClass]="isInStock(item.stockType) ? 'text-green-500' : 'text-red-500'"
                          title="{{ isInStock(item.stockType) ? 'В наличии' : 'Нет в наличии' }}"
                       ></i>
                        <div class="min-w-0 flex-1">
                          <span
                            class="truncate text-sm rounded px-0.5 -mx-0.5 inline"
                            [class.bg-yellow-200]="isItemHighlighted(item.id)"
                          >
                            <span class="font-semibold">{{ item.brand }}</span> {{ item.oem }}
                          </span>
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
  /** productId, для которого показывать подсветку (например, артикул, по которому открыли drawer). */
  readonly highlightProductId = input<number | null>(null);
  /** Показывать заголовок «Комплекты» (в drawer можно скрыть, т.к. заголовок у drawer). */
  readonly showTitle = input<boolean>(true);
  /** Растягивать на всю ширину (для drawer). */
  readonly fullWidth = input<boolean>(false);

  readonly selectKit = output<Kit>();
  readonly selectKitItem = output<KitWithQnt>();
  readonly resetToMainProduct = output<void>();

  /** Является ли этот комплект подсвеченным (открыли по клику на бейдж «Комплект»). */
  protected isKitHighlighted(kit: Kit): boolean {
    return this.highlightProductId() === kit.id;
  }

  /** Является ли этот элемент комплекта подсвеченным (открыли по клику на бейдж «В комплекте»). */
  protected isItemHighlighted(itemId: number): boolean {
    return this.highlightProductId() === itemId;
  }

  /** Показать бейдж «Входит в состав» у комплекта, если highlightProductId — элемент этого комплекта (не сам комплект). */
  protected isHighlightInKitItems(kit: Kit): boolean {
    const pid = this.highlightProductId();
    if (pid == null || pid === kit.id) return false;
    return kit.items?.some(it => it.id === pid) ?? false;
  }

  /** Признак «в наличии» по stockType (зелёный круг). */
  protected isInStock(stockType: StockType | null | undefined): boolean {
    return stockType === StockType.ProductInStock || stockType === StockType.CrossInStock;
  }

}
