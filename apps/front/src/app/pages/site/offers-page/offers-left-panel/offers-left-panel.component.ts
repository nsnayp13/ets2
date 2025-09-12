import { Component, Input } from '@angular/core';
import { NgClass, NgForOf, NgIf } from '@angular/common';
import { Kit, ProductImage, ProductBase } from '@common/back-gql/graphql';
import { AccordionComponent } from 'lib/ui-lib/src/lib/components/accordion/accordion.component';

@Component({
	selector: 'ets-offers-left-panel',
	standalone: true,
	templateUrl: './offers-left-panel.component.html',
	styleUrls: ['./offers-left-panel.component.scss'],
	imports: [NgClass, NgForOf, NgIf, AccordionComponent],
})
export class OffersLeftPanelComponent {
	@Input() images: ProductImage[] = [];
	@Input() kits: Kit[] = [];
	@Input() product: ProductBase | null = null;

	// Удалены старые тестовые значения mainImage, gallery, kits, imagesFromOffers

	showKits = true;
	expandedGroups = new Set<number>();
	expandedItems = new Set<string>();

	toggleKits() {
		this.showKits = !this.showKits;
	}

	toggleGroup(idx: number) {
		if (this.expandedGroups.has(idx)) {
			this.expandedGroups.delete(idx);
		} else {
			this.expandedGroups.add(idx);
		}
	}
	toggleItem(key: string) {
		if (this.expandedItems.has(key)) {
			this.expandedItems.delete(key);
		} else {
			this.expandedItems.add(key);
		}
	}
}
