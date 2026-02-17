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
  template: `
    @if (items().length > 0) {
      <div class="w-64 shrink-0">
        <h3 class="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">Альтернативы</h3>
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
