import { Component } from '@angular/core';
import { NgClass, NgForOf, NgIf } from '@angular/common';

@Component({
	selector: 'ets-offers-left-panel',
	standalone: true,
	templateUrl: './offers-left-panel.component.html',
	styleUrls: ['./offers-left-panel.component.scss'],
	imports: [NgClass, NgForOf, NgIf],
})
export class OffersLeftPanelComponent {
	mainImage = 'https://via.placeholder.com/300x200?text=Main+Image';
	gallery = [
		'https://via.placeholder.com/60x60?text=1',
		'https://via.placeholder.com/60x60?text=2',
		'https://via.placeholder.com/60x60?text=3',
		'https://via.placeholder.com/60x60?text=4',
		'https://via.placeholder.com/60x60?text=5',
		'https://via.placeholder.com/60x60?text=6',
		'https://via.placeholder.com/60x60?text=7',
		'https://via.placeholder.com/60x60?text=8',
	];
	kits = [
		{ text: 'ZF 1316202025 Вал первичный 57 Т.' },
		{ text: 'Комплект 2' },
		{ text: 'Комплект 3' },
		{ text: 'Комплект 4' },
		{ text: 'Комплект 5' },
		{ text: 'Комплект 6' },
	];
	showKits = true;
	showAllKits = false;

	get visibleKits() {
		return this.showAllKits ? this.kits : this.kits.slice(0, 1);
	}
	get hiddenKitsCount() {
		return this.kits.length - this.visibleKits.length;
	}
}
