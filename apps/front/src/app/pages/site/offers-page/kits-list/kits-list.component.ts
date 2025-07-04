import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-kits-list',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './kits-list.component.html',
	styleUrl: './kits-list.component.scss',
})
export class KitsListComponent {
	@Input() title = '';
	@Input() group = '';
	@Input() items: { icon: 'green' | 'red'; text: string }[] = [];

	showAll = false;

	get visibleItems() {
		return this.showAll ? this.items : this.items.slice(0, 1);
	}

	get hiddenCount() {
		return this.items.length > 1 ? this.items.length - 1 : 0;
	}

	showRest() {
		this.showAll = true;
	}
}
