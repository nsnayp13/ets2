import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccordionModule } from 'primeng/accordion';
import { ProductStockModel } from '@common/back-gql/graphql';

export interface ProductClickPayload {
	brand: string;
	oem: string;
	productId?: number;
	/** Префикс заголовка панели офферов, как у комплектов: «Предложения из …». */
	offersPanelTitlePrefix: string;
}

/**
 * Панель сопутствующих товаров. Стиль как у комплектов — заголовок + список, клик по товару — навигация.
 */
@Component({
	selector: 'app-offer-associated-panel',
	standalone: true,
	imports: [CommonModule, AccordionModule],
	styles: [
		`:host h3 { font-family: 'Exo 2', sans-serif; }`,
		`
			:host ::ng-deep .p-accordioncontent-content {
				padding: 0;
			}
		`,
		`
			:host ::ng-deep .p-accordionheader {
				padding: 0.375rem 0.5rem;
			}
		`,
	],
	template: `
		@if (items().length > 0) {
			<div class="w-64 shrink-0">
				<h3 class="text-2xl font-black tracking-tight text-[#22262d]">Сопутствующие товары</h3>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613] mb-4"></div>
				<div class="flex flex-col gap-1">
					@for (item of items(); track item.id) {
						<button
							type="button"
							class="w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer flex flex-col gap-0.5 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-300"
							(click)="onItemClick(item)"
						>
							<span class="truncate font-medium text-gray-800">
								{{ item.brand }} {{ item.oem }}
							</span>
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
export class OfferAssociatedPanelComponent {
	readonly items = input.required<ProductStockModel[]>();
	readonly productClick = output<ProductClickPayload>();

	protected onItemClick(item: ProductStockModel): void {
		const brand = item.brand ?? '';
		const oem = item.oem ?? '';
		if (brand || oem) {
			this.productClick.emit({
				brand,
				oem,
				productId: item.id,
				offersPanelTitlePrefix: 'Предложения из сопутствующего товара',
			});
		}
	}
}
