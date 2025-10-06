import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { NgClass, NgForOf, NgIf, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
	Kit,
	ProductBase,
	ProductImage,
	Alternative,
	ProductStockModel,
	ComplexReplace,
} from '@common/back-gql/graphql';
import { AccordionComponent } from 'lib/ui-lib/src/lib/components/accordion/accordion.component';
import { OffersOnlyStore } from '../../../../shared/signal-store/offers-only.signal-store';

@Component({
	selector: 'ets-offers-left-panel',
	standalone: true,
	templateUrl: './offers-left-panel.component.html',
	styleUrls: ['./offers-left-panel.component.scss'],
	imports: [NgClass, NgForOf, NgIf, NgTemplateOutlet, AccordionComponent, RouterLink],
})
export class OffersLeftPanelComponent {
	private readonly offersStore = inject(OffersOnlyStore);

	@Input() images: ProductImage[] = [];
	@Input() kits: Kit[] = [];
	@Input() product: ProductBase | null = null;
	@Input() alternatives: Alternative[] = [];
	@Input() associated: ProductStockModel[] = [];
	@Input() complexReplaces: ComplexReplace[] = [];

	@Output() oemClicked = new EventEmitter<string>();

	// Удалены старые тестовые значения mainImage, gallery, kits, imagesFromOffers

	showKits = true;
	showAlternatives = true;
	showAssociated = true;
	showComplexReplaces = true;
	expandedGroups = new Set<number>();
	expandedItems = new Set<string>();

	toggleKits() {
		this.showKits = !this.showKits;
	}

	toggleAlternatives() {
		this.showAlternatives = !this.showAlternatives;
	}

	toggleAssociated() {
		this.showAssociated = !this.showAssociated;
	}

	toggleComplexReplaces() {
		this.showComplexReplaces = !this.showComplexReplaces;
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

	searchProduct(oemCode: string | null | undefined): void {
		if (oemCode) {
			this.oemClicked.emit(oemCode);
			this.offersStore.searchByOem(oemCode, 1);
			return;
		}
	}
}
