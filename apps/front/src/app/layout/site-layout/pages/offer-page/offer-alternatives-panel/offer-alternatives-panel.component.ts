import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Alternative } from '@common/back-gql/graphql';

export interface ProductClickPayload {
  brand: string;
  oem: string;
  productId?: number;
  /** Префикс заголовка панели офферов, как у комплектов: «Предложения из …». */
  offersPanelTitlePrefix: string;
}

/**
 * Панель альтернатив. Стиль как у комплектов — заголовок + список, клик по товару — навигация.
 */
@Component({
  selector: 'app-offer-alternatives-panel',
  standalone: true,
  imports: [CommonModule],
  styles: [`:host h3 { font-family: 'Exo 2', sans-serif; }`],
  template: `
    @if (items().length > 0) {
      <div class="w-64 shrink-0">
        <h3 class="text-2xl font-black tracking-tight text-[#22262d]">Альтернативы</h3>
        <div class="mt-3 h-1 w-14 rounded-full bg-[#e30613] mb-4"></div>
        <div class="flex flex-col gap-1">
          @for (item of items(); track item.id) {
            <button
              type="button"
              class="w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer flex flex-col gap-0.5 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-300"
              (click)="onItemClick(item)"
            >
              <span class="truncate font-medium text-gray-800">{{ item.brand }} {{ item.oem }}</span>
              @if (item.name) {
                <span class="text-gray-400 truncate">{{ item.name }}</span>
              }
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class OfferAlternativesPanelComponent {
  readonly items = input.required<Alternative[]>();
  readonly productClick = output<ProductClickPayload>();

  protected onItemClick(item: Alternative): void {
    const brand = item.brand ?? '';
    const oem = item.oem ?? '';
    if (brand || oem) {
      this.productClick.emit({
        brand,
        oem,
        productId: item.id,
        offersPanelTitlePrefix: 'Предложения из альтернативы',
      });
    }
  }
}
