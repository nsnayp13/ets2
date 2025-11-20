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
	OnChanges,
	SimpleChanges,
	ViewChild,
	ElementRef,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomScrollComponent } from '../custom-scroll/custom-scroll.component';

@Component({
	selector: 'lib-tabs',
	standalone: true,
	imports: [CommonModule, FormsModule, CustomScrollComponent],
	templateUrl: './tabs.component.html',
	styleUrl: './tabs.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsComponent implements AfterViewInit, OnDestroy, OnChanges {
	@Input() data: any[] = []; // Инициализация пустым массивом, чтобы избежать ошибки undefined

	@ContentChild('tab', { read: TemplateRef }) tabTemplate!: TemplateRef<any>;
	@ContentChild('tabContent', { read: TemplateRef }) tabContentTemplate!: TemplateRef<any>;

	@Input() destroyOnChange = false;
	@Input() height?: string; // Максимальная высота контейнера
	@Input() maxWidth?: string; // Максимальная ширина полоски табов
	@Input() maxContentHeight?: string; // Максимальная высота контента таба (например, '300px')
	@Input() showExpandButton = false; // Показывать ли кнопку "Подробнее"
	// Новые опции отображения
	@Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
	@Input() underline = true; // подчеркивание пунктов табов
	@Input() tabsWidthPercent: number = 30; // для вертикального режима
	@Input() contentWidthPercent: number = 70; // для вертикального режима
	// Управление активной вкладкой (как в PrimeNG)
	@Input() activeIndex: number | null = null; // [(activeIndex)] поддерживается через activeIndexChange
	@Output() activeIndexChange = new EventEmitter<number>();
	// Индекс активного таба по умолчанию (fallback, если activeIndex не задан)
	@Input() initialActiveIndex: number = 0;
	@Output() tabChange = new EventEmitter<any>();

	activeTabIndex = 0;

	public isBrowser: boolean;

	@ViewChild('tabsListContainer', { static: false }) tabsListContainer?: ElementRef<HTMLElement>;
	@ViewChild('tabsList', { static: false }) tabsList?: ElementRef<HTMLElement>;

	showLeftArrow = false;
	showRightArrow = false;
	private scrollPosition = 0;
	private readonly scrollStep = 150;

	// Состояние развернутости контента для каждого таба
	expandedTabs = new Set<number>();

	constructor(
		@Inject(PLATFORM_ID) private platformId: object,
		private cdr: ChangeDetectorRef,
	) {
		this.isBrowser = isPlatformBrowser(this.platformId);
	}

	ngAfterViewInit() {
		// Устанавливаем активный таб по умолчанию, если задан
		const count = Array.isArray(this.data) ? this.data.length : 0;
		const src = this.activeIndex ?? this.initialActiveIndex ?? 0;
		const idx = Math.min(Math.max(src, 0), Math.max(count - 1, 0));
		this.activeTabIndex = idx;

		if (this.isBrowser && this.orientation === 'horizontal') {
			setTimeout(() => {
				this.updateArrowsVisibility();
			}, 0);
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		if ('activeIndex' in changes && this.activeIndex != null) {
			const count = Array.isArray(this.data) ? this.data.length : 0;
			const idx = Math.min(Math.max(this.activeIndex, 0), Math.max(count - 1, 0));
			this.activeTabIndex = idx;
		}
		if (
			('data' in changes || 'orientation' in changes) &&
			this.isBrowser &&
			this.orientation === 'horizontal'
		) {
			setTimeout(() => {
				this.updateArrowsVisibility();
			}, 0);
		}
	}

	// eslint-disable-next-line @angular-eslint/no-empty-lifecycle-method
	ngOnDestroy() {
		// Компонент уничтожен - CustomScrollComponent сам очищает ресурсы
	}

	@HostListener('window:resize')
	onResize() {
		if (this.isBrowser && this.orientation === 'horizontal') {
			this.updateArrowsVisibility();
		}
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
		this.activeIndexChange.emit(index);

		// Прокручиваем к активному табу, если он вне видимой области
		if (this.isBrowser && this.orientation === 'horizontal') {
			setTimeout(() => {
				this.scrollToActiveTab(index);
			}, 0);
		}
	}

	scrollToActiveTab(index: number): void {
		if (!this.tabsList?.nativeElement || !this.tabsListContainer?.nativeElement) return;

		const list = this.tabsList.nativeElement;
		const container = this.tabsListContainer.nativeElement;
		const tabItems = list.querySelectorAll('li');

		if (!tabItems[index]) return;

		const activeTab = tabItems[index] as HTMLElement;
		const containerWidth = container.clientWidth;
		const tabLeft = activeTab.offsetLeft;
		const tabWidth = activeTab.offsetWidth;
		const currentScroll = this.scrollPosition;

		// Реальная позиция таба с учетом текущей прокрутки
		const tabRelativeLeft = tabLeft - currentScroll;

		// Если таб находится слева от видимой области
		if (tabRelativeLeft < 0) {
			this.scrollPosition = Math.max(0, tabLeft - 10);
			list.style.transform = `translateX(-${this.scrollPosition}px)`;
		}
		// Если таб находится справа от видимой области
		else if (tabRelativeLeft + tabWidth > containerWidth) {
			this.scrollPosition = tabLeft + tabWidth - containerWidth + 10;
			const maxScroll = Math.max(0, list.scrollWidth - containerWidth);
			this.scrollPosition = Math.min(maxScroll, this.scrollPosition);
			list.style.transform = `translateX(-${this.scrollPosition}px)`;
		}

		this.updateArrowsVisibility();
	}

	// Метод для оптимизации производительности ngFor
	trackByIndex(index: number, _item: any): number {
		return index;
	}

	updateArrowsVisibility(): void {
		if (
			!this.isBrowser ||
			!this.tabsListContainer?.nativeElement ||
			!this.tabsList?.nativeElement
		) {
			return;
		}

		const container = this.tabsListContainer.nativeElement;
		const list = this.tabsList.nativeElement;

		const containerWidth = container.clientWidth;
		const listWidth = list.scrollWidth;

		// Проверяем, есть ли переполнение вообще
		const hasOverflow = listWidth > containerWidth;

		if (!hasOverflow) {
			this.showLeftArrow = false;
			this.showRightArrow = false;
			this.scrollPosition = 0;
			list.style.transform = '';
		} else {
			this.showLeftArrow = this.scrollPosition > 0;
			this.showRightArrow = this.scrollPosition < listWidth - containerWidth - 1;
		}

		this.cdr.detectChanges();
	}

	scrollLeft(): void {
		if (!this.tabsList?.nativeElement) return;

		this.scrollPosition = Math.max(0, this.scrollPosition - this.scrollStep);
		this.tabsList.nativeElement.style.transform = `translateX(-${this.scrollPosition}px)`;
		this.updateArrowsVisibility();
	}

	scrollRight(): void {
		if (!this.tabsList?.nativeElement || !this.tabsListContainer?.nativeElement) return;

		const container = this.tabsListContainer.nativeElement;
		const list = this.tabsList.nativeElement;
		const maxScroll = list.scrollWidth - container.clientWidth;

		this.scrollPosition = Math.min(maxScroll, this.scrollPosition + this.scrollStep);
		this.tabsList.nativeElement.style.transform = `translateX(-${this.scrollPosition}px)`;
		this.updateArrowsVisibility();
	}

	isExpanded(index: number): boolean {
		return this.expandedTabs.has(index);
	}

	toggleExpand(index: number): void {
		if (this.expandedTabs.has(index)) {
			this.expandedTabs.delete(index);
		} else {
			this.expandedTabs.add(index);
		}
		this.cdr.detectChanges();
	}
}
