import {
	ChangeDetectionStrategy,
	Component,
	ContentChild,
	Input,
	Output,
	EventEmitter,
	TemplateRef,
	AfterViewInit,
	OnDestroy,
	HostListener,
	Inject,
	PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomScrollComponent } from '../custom-scroll/custom-scroll.component';

@Component({
	selector: 'lib-tabs',
	imports: [CommonModule, FormsModule, CustomScrollComponent],
	templateUrl: './tabs.component.html',
	styleUrl: './tabs.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent implements AfterViewInit, OnDestroy {
	@Input() data: any[] = []; // Инициализация пустым массивом, чтобы избежать ошибки undefined

	@ContentChild('tab', { read: TemplateRef }) tabTemplate!: TemplateRef<any>;
	@ContentChild('tabContent', { read: TemplateRef }) tabContentTemplate!: TemplateRef<any>;

	@Input() destroyOnChange = false;
	@Input() height?: string; // Максимальная высота контейнера
	@Input() maxWidth?: string; // Максимальная ширина полоски табов
	// Новые опции отображения
	@Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
	@Input() underline = true; // подчеркивание пунктов табов
	@Input() tabsWidthPercent: number = 30; // для вертикального режима
	@Input() contentWidthPercent: number = 70; // для вертикального режима
	@Output() tabChange = new EventEmitter<any>();

	activeTabIndex = 0;

	public isBrowser: boolean;

	constructor(@Inject(PLATFORM_ID) private platformId: object) {
		this.isBrowser = isPlatformBrowser(this.platformId);
	}

	// eslint-disable-next-line @angular-eslint/no-empty-lifecycle-method
	ngAfterViewInit() {
		// Компонент инициализирован - CustomScrollComponent сам управляет скроллом
	}

	// eslint-disable-next-line @angular-eslint/no-empty-lifecycle-method
	ngOnDestroy() {
		// Компонент уничтожен - CustomScrollComponent сам очищает ресурсы
	}

	@HostListener('window:resize')
	onResize() {
		// Обработка изменения размера окна
	}

	setActiveTab(index: number) {
		// Эмитим событие смены таба с полной информацией
		if (this.activeTabIndex !== index) {
			const previousTab = this.data[this.activeTabIndex];
			const newTab = this.data[index];

			this.tabChange.emit({
				previousTab,
				newTab,
				previousIndex: this.activeTabIndex,
				newIndex: index,
			});
		}

		this.activeTabIndex = index;
	}

	// Метод для оптимизации производительности ngFor
	trackByIndex(index: number, _item: any): number {
		return index;
	}
}
