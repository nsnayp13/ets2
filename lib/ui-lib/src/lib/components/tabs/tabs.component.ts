import {
	ChangeDetectionStrategy,
	Component,
	ContentChild,
	Input,
	Output,
	EventEmitter,
	TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'lib-tabs',
	imports: [CommonModule, FormsModule],
	templateUrl: './tabs.component.html',
	styleUrl: './tabs.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent {
	@Input() data: any[] = []; // Инициализация пустым массивом, чтобы избежать ошибки undefined

	@ContentChild('tab', { read: TemplateRef }) tabTemplate!: TemplateRef<any>;
	@ContentChild('tabContent', { read: TemplateRef }) tabContentTemplate!: TemplateRef<any>;

	@Input() destroyOnChange = false;

	@Output() tabChange = new EventEmitter<any>();

	activeTabIndex = 0;

	setActiveTab(index: number, event?: Event) {
		event?.preventDefault();

		// Эмитим событие смены таба с полной информацией
		if (this.activeTabIndex !== index) {
			const previousTab = this.data[this.activeTabIndex];
			const newTab = this.data[index];

			this.tabChange.emit({
				previousTab,
				newTab,
				previousIndex: this.activeTabIndex,
				newIndex: index,
				event,
			});
		}

		this.activeTabIndex = index;
	}
}
