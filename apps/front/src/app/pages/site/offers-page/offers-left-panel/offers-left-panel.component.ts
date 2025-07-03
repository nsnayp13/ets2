import { Component, Input } from '@angular/core';
import { NgClass, NgForOf, NgIf } from '@angular/common';

@Component({
	selector: 'ets-offers-left-panel',
	standalone: true,
	templateUrl: './offers-left-panel.component.html',
	styleUrls: ['./offers-left-panel.component.scss'],
	imports: [NgClass, NgForOf, NgIf],
})
export class OffersLeftPanelComponent {
	@Input() gallery: string[] = [];
	@Input() kits: { icon: string; text: string }[] = [];
	@Input() kitsCount = 0;
}
