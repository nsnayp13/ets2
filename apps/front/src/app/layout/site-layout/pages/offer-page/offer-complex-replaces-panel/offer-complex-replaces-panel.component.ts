import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccordionModule } from 'primeng/accordion';
import { ComplexReplace, ComplexProduct } from '@common/back-gql/graphql';

export interface ProductClickPayload {
  brand: string;
  oem: string;
  productId?: number;
  /** Префикс заголовка панели офферов, как у комплектов: «Предложения из …». */
  offersPanelTitlePrefix: string;
}

/**
 * Панель комплексных замен. Accordion по каждой замене, внутри — productsFrom / productsTo, клик — навигация.
 */
@Component({
  selector: 'app-offer-complex-replaces-panel',
  standalone: true,
  imports: [CommonModule, AccordionModule],
  styles: [
    `:host h3 { font-family: 'Exo 2', sans-serif; }`,
    `:host ::ng-deep .p-accordioncontent-content { padding: 0.375rem 0.5rem; }`,
    `:host ::ng-deep .p-accordionheader { padding: 0.375rem 0.5rem; }`,
  ],
  template: `
    @if (items().length > 0) {
      <div class="w-64 shrink-0">
        <h3 class="text-2xl font-black tracking-tight text-[#22262d]">Комплексные замены</h3>
        <div class="mt-3 h-1 w-14 rounded-full bg-[#e30613] mb-4"></div>
        <p-accordion [value]="null">
          @for (cr of items(); track cr.id) {
            <p-accordion-panel [value]="cr.id">
              <p-accordion-header>
                <span class="text-sm font-medium truncate block">{{ cr.name }}</span>
              </p-accordion-header>
              <p-accordion-content>
                @if (cr.description) {
                  <p class="text-xs text-gray-500 mb-2">{{ cr.description }}</p>
                }
                <div class="flex flex-col gap-2">
                  @if (cr.products.productsFrom.length) {
                    <div>
                      <span class="text-[10px] uppercase text-gray-400">Исходные</span>
                      <div class="flex flex-col gap-0.5 mt-1">
                        @for (p of cr.products.productsFrom; track p.id) {
                          <button
                            type="button"
                            class="w-full text-left px-2 py-1 rounded text-xs hover:bg-gray-50 truncate focus:outline-none focus:ring-1 focus:ring-blue-300"
                            (click)="onProductClick(p)"
                          >
                            {{ p.brand }} {{ p.oem }} @if (p.name) { — {{ p.name }} }
                          </button>
                        }
                      </div>
                    </div>
                  }
                  @if (cr.products.productsTo.length) {
                    <div>
                      <span class="text-[10px] uppercase text-gray-400">Замена</span>
                      <div class="flex flex-col gap-0.5 mt-1">
                        @for (p of cr.products.productsTo; track p.id) {
                          <button
                            type="button"
                            class="w-full text-left px-2 py-1 rounded text-xs hover:bg-gray-50 truncate focus:outline-none focus:ring-1 focus:ring-blue-300"
                            (click)="onProductClick(p)"
                          >
                            {{ p.brand }} {{ p.oem }} @if (p.name) { — {{ p.name }} }
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </p-accordion-content>
            </p-accordion-panel>
          }
        </p-accordion>
      </div>
    }
  `,
})
export class OfferComplexReplacesPanelComponent {
  readonly items = input.required<ComplexReplace[]>();
  readonly productClick = output<ProductClickPayload>();

  protected onProductClick(p: ComplexProduct): void {
    const brand = p.brand ?? '';
    const oem = p.oem ?? '';
    if (brand || oem) {
      this.productClick.emit({
        brand,
        oem,
        productId: p.id,
        offersPanelTitlePrefix: 'Предложения из замены',
      });
    }
  }
}
