import {
	Component,
	Input,
	ElementRef,
	ViewChild,
	AfterViewInit,
	OnDestroy,
	HostListener,
	Inject,
	PLATFORM_ID,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';

@Component({
	selector: 'lib-custom-scroll',
	templateUrl: './custom-scroll.component.html',
	styleUrls: ['./custom-scroll.component.scss'],
	standalone: true,
	imports: [CommonModule],
})
export class CustomScrollComponent implements AfterViewInit, OnDestroy {
	@Input() direction: 'vertical' | 'horizontal' | 'both' = 'vertical';
	@Input() maxHeight?: string;
	@Input() maxWidth?: string;

	@ViewChild('contentRef', { static: false }) contentRef!: ElementRef<HTMLElement>;
	@ViewChild('verticalThumb', { static: false }) verticalThumb!: ElementRef<HTMLElement>;
	@ViewChild('horizontalThumb', { static: false }) horizontalThumb!: ElementRef<HTMLElement>;

	showVerticalScrollbar = false;
	showHorizontalScrollbar = false;
	isHovered = false;
	private isBrowser = false;

	private isDraggingVertical = false;
	private isDraggingHorizontal = false;
	private startY = 0;
	private startX = 0;
	private startScrollTop = 0;
	private startScrollLeft = 0;
	private mutationObserver?: MutationObserver;

	constructor(@Inject(PLATFORM_ID) platformId: object) {
		this.isBrowser = isPlatformBrowser(platformId);
	}

	ngAfterViewInit(): void {
		if (this.isBrowser) {
			this.checkScrollbars();
			this.setupMutationObserver();
		}
	}

	ngOnDestroy(): void {
		if (this.isBrowser) {
			this.removeEventListeners();
			this.disconnectMutationObserver();
		}
	}

	@HostListener('mouseenter')
	onMouseEnter(): void {
		if (this.isBrowser) {
			this.isHovered = true;
			console.log('CustomScroll: Mouse enter, hovered:', this.isHovered);
		}
	}

	@HostListener('mouseleave')
	onMouseLeave(): void {
		if (this.isBrowser) {
			this.isHovered = false;
			console.log('CustomScroll: Mouse leave, hovered:', this.isHovered);
		}
	}

	@HostListener('window:resize')
	onResize(): void {
		if (this.isBrowser) {
			this.checkScrollbars();
		}
	}

	@HostListener('wheel', ['$event'])
	onWheel(event: WheelEvent): void {
		if (!this.isBrowser || !this.contentRef?.nativeElement) return;

		const element = this.contentRef.nativeElement;

		if (this.direction === 'vertical' || this.direction === 'both') {
			event.preventDefault();
			element.scrollTop += event.deltaY;
		}

		if (this.direction === 'horizontal' || this.direction === 'both') {
			event.preventDefault();
			element.scrollLeft += event.deltaX;
		}
	}

	onScroll(): void {
		if (this.isBrowser) {
			console.log('CustomScroll: Scroll event triggered');
			this.updateThumbPositions();
		}
	}

	onVerticalThumbMouseDown(event: MouseEvent): void {
		if (!this.isBrowser) return;

		event.preventDefault();
		this.isDraggingVertical = true;
		this.startY = event.clientY;
		this.startScrollTop = this.contentRef.nativeElement.scrollTop;

		document.addEventListener('mousemove', this.onVerticalMouseMove);
		document.addEventListener('mouseup', this.onMouseUp);
	}

	onHorizontalThumbMouseDown(event: MouseEvent): void {
		if (!this.isBrowser) return;

		event.preventDefault();
		this.isDraggingHorizontal = true;
		this.startX = event.clientX;
		this.startScrollLeft = this.contentRef.nativeElement.scrollLeft;

		document.addEventListener('mousemove', this.onHorizontalMouseMove);
		document.addEventListener('mouseup', this.onMouseUp);
	}

	private onVerticalMouseMove = (event: MouseEvent): void => {
		if (!this.isDraggingVertical || !this.isBrowser) return;

		const deltaY = event.clientY - this.startY;
		const scrollRatio =
			deltaY /
			(this.contentRef.nativeElement.clientHeight -
				this.verticalThumb.nativeElement.offsetHeight);
		const maxScrollTop =
			this.contentRef.nativeElement.scrollHeight - this.contentRef.nativeElement.clientHeight;

		this.contentRef.nativeElement.scrollTop = this.startScrollTop + scrollRatio * maxScrollTop;
	};

	private onHorizontalMouseMove = (event: MouseEvent): void => {
		if (!this.isDraggingHorizontal || !this.isBrowser) return;

		const deltaX = event.clientX - this.startX;
		const scrollRatio =
			deltaX /
			(this.contentRef.nativeElement.clientWidth -
				this.horizontalThumb.nativeElement.offsetWidth);
		const maxScrollLeft =
			this.contentRef.nativeElement.scrollWidth - this.contentRef.nativeElement.clientWidth;

		this.contentRef.nativeElement.scrollLeft =
			this.startScrollLeft + scrollRatio * maxScrollLeft;
	};

	private onMouseUp = (): void => {
		if (!this.isBrowser) return;

		this.isDraggingVertical = false;
		this.isDraggingHorizontal = false;
		this.removeEventListeners();
	};

	private removeEventListeners(): void {
		if (!this.isBrowser) return;

		document.removeEventListener('mousemove', this.onVerticalMouseMove);
		document.removeEventListener('mousemove', this.onHorizontalMouseMove);
		document.removeEventListener('mouseup', this.onMouseUp);
	}

	private checkScrollbars(): void {
		if (!this.isBrowser) return;

		setTimeout(() => {
			if (!this.contentRef?.nativeElement) return;

			const element = this.contentRef.nativeElement;

			console.log('CustomScroll Debug:', {
				direction: this.direction,
				scrollHeight: element.scrollHeight,
				clientHeight: element.clientHeight,
				scrollWidth: element.scrollWidth,
				clientWidth: element.clientWidth,
				maxHeight: this.maxHeight,
			});

			// Проверяем вертикальный скролл
			if (this.direction === 'vertical' || this.direction === 'both') {
				this.showVerticalScrollbar = element.scrollHeight > element.clientHeight;
				console.log('Vertical scrollbar:', this.showVerticalScrollbar);
			}

			// Проверяем горизонтальный скролл
			if (this.direction === 'horizontal' || this.direction === 'both') {
				this.showHorizontalScrollbar = element.scrollWidth > element.clientWidth;
				console.log('Horizontal scrollbar:', this.showHorizontalScrollbar);
			}
		}, 100); // Увеличиваем задержку для полной загрузки контента
	}

	private updateThumbPositions(): void {
		if (!this.contentRef?.nativeElement || !this.isBrowser) return;

		const element = this.contentRef.nativeElement;

		// Обновляем позицию вертикального thumb
		if (this.showVerticalScrollbar && this.verticalThumb?.nativeElement) {
			const scrollRatio = element.scrollTop / (element.scrollHeight - element.clientHeight);
			const maxThumbTop =
				element.clientHeight - this.verticalThumb.nativeElement.offsetHeight;
			const thumbTop = scrollRatio * maxThumbTop;
			this.verticalThumb.nativeElement.style.top = thumbTop + 'px';

			console.log('CustomScroll: Vertical thumb position:', {
				scrollTop: element.scrollTop,
				scrollHeight: element.scrollHeight,
				clientHeight: element.clientHeight,
				scrollRatio,
				thumbTop,
			});
		}

		// Обновляем позицию горизонтального thumb
		if (this.showHorizontalScrollbar && this.horizontalThumb?.nativeElement) {
			const scrollRatio = element.scrollLeft / (element.scrollWidth - element.clientWidth);
			const maxThumbLeft =
				element.clientWidth - this.horizontalThumb.nativeElement.offsetWidth;
			const thumbLeft = scrollRatio * maxThumbLeft;
			this.horizontalThumb.nativeElement.style.left = thumbLeft + 'px';

			console.log('CustomScroll: Horizontal thumb position:', {
				scrollLeft: element.scrollLeft,
				scrollWidth: element.scrollWidth,
				clientWidth: element.clientWidth,
				scrollRatio,
				thumbLeft,
			});
		}
	}

	get verticalThumbHeight(): number {
		if (!this.contentRef?.nativeElement || !this.isBrowser) return 0;

		const element = this.contentRef.nativeElement;
		const ratio = element.clientHeight / element.scrollHeight;
		return Math.max(20, ratio * element.clientHeight);
	}

	get horizontalThumbWidth(): number {
		if (!this.contentRef?.nativeElement || !this.isBrowser) return 0;

		const element = this.contentRef.nativeElement;
		const ratio = element.clientWidth / element.scrollWidth;
		return Math.max(20, ratio * element.clientWidth);
	}

	private setupMutationObserver(): void {
		if (!this.isBrowser || !this.contentRef?.nativeElement) return;

		this.mutationObserver = new MutationObserver(() => {
			this.checkScrollbars();
		});

		this.mutationObserver.observe(this.contentRef.nativeElement, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['style', 'class'],
		});
	}

	private disconnectMutationObserver(): void {
		if (this.mutationObserver) {
			this.mutationObserver.disconnect();
		}
	}
}
