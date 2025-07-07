import { Component } from '@angular/core';
import { NgClass, NgForOf, NgIf } from '@angular/common';
import { AccordionComponent } from 'lib/ui-lib/src/lib/components/accordion/accordion.component';

@Component({
	selector: 'ets-offers-left-panel',
	standalone: true,
	templateUrl: './offers-left-panel.component.html',
	styleUrls: ['./offers-left-panel.component.scss'],
	imports: [NgClass, NgForOf, NgIf, AccordionComponent],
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
		{
			group: 'группа аналогов 1',
			items: [
				{
					text: 'Вал первичный',
					children: [
						{ text: '1354302019 Трубка пластиковая первичного вала КПП' },
						{ text: '0630502027 Кольцо стопорное 50X2' },
						{ text: '0750101179 Шайба подпорная' },
						{ text: '1355302002 Вал первичный 57 Т. (без масл. трубки и сальника)' },
					],
				},
				{
					text: 'Вал первичный 57 Т.',
					children: [],
				},
			],
		},
		{
			group: 'группа аналогов 2',
			items: [
				{
					text: 'KACMAZLAR K2000851 Первичный вал в сборе ZF 1315102035',
					children: [],
				},
			],
		},
		{
			group: 'группа аналогов 3',
			items: [
				{
					text: 'KACMAZLAR K2000849 Вал первичный в сборе',
					children: [],
				},
			],
		},
		{
			group: 'группа аналогов 4',
			items: [
				{
					text: 'KACMAZLAR K2000848 Вал первичный в сборе',
					children: [],
				},
			],
		},
	];

	expandedGroups = new Set<number>();
	expandedItems = new Set<string>();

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
