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
	private removeWheelListener?: () => void;

	constructor(@Inject(PLATFORM_ID) platformId: object) {
		this.isBrowser = isPlatformBrowser(platformId);
	}

	ngAfterViewInit(): void {
		if (this.isBrowser) {
			this.checkScrollbars();
			this.setupMutationObserver();
			this.setupWheelListener();
		}
	}

	ngOnDestroy(): void {
		if (this.isBrowser) {
			this.removeEventListeners();
			this.disconnectMutationObserver();
			this.teardownWheelListener();
		}
	}

	@HostListener('mouseenter')
	onMouseEnter(): void {
		if (this.isBrowser) {
			this.isHovered = true;
		}
	}

	@HostListener('mouseleave')
	onMouseLeave(): void {
		if (this.isBrowser) {
			this.isHovered = false;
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
		const canScrollVert =
			(this.direction === 'vertical' || this.direction === 'both') &&
			element.scrollHeight > element.clientHeight;
		const canScrollHorz =
			(this.direction === 'horizontal' || this.direction === 'both') &&
			element.scrollWidth > element.clientWidth;

		let scrolled = false;
		if (canScrollVert && event.deltaY !== 0) {
			const prev = element.scrollTop;
			element.scrollTop = prev + event.deltaY;
			scrolled = scrolled || element.scrollTop !== prev;
		}

		if (canScrollHorz && event.deltaX !== 0) {
			const prev = element.scrollLeft;
			element.scrollLeft = prev + event.deltaX;
			scrolled = scrolled || element.scrollLeft !== prev;
		}

		if (scrolled) {
			event.preventDefault();
			this.updateThumbPositions();
		}
	}

	private setupWheelListener(): void {
		const element = this.contentRef?.nativeElement;
		if (!element) return;
		const handler = (event: WheelEvent) => {
			// Делаем нативный слушатель непассивным, чтобы preventDefault работал
			this.onWheel(event);
		};
		element.addEventListener('wheel', handler, { passive: false });
		this.removeWheelListener = () =>
			element.removeEventListener('wheel', handler as EventListener);
	}

	private teardownWheelListener(): void {
		if (this.removeWheelListener) {
			this.removeWheelListener();
			this.removeWheelListener = undefined;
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

			// Проверяем вертикальный скролл
			if (this.direction === 'vertical' || this.direction === 'both') {
				this.showVerticalScrollbar = element.scrollHeight > element.clientHeight;
			}

			// Проверяем горизонтальный скролл
			if (this.direction === 'horizontal' || this.direction === 'both') {
				this.showHorizontalScrollbar = element.scrollWidth > element.clientWidth;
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
		}

		// Обновляем позицию горизонтального thumb
		if (this.showHorizontalScrollbar && this.horizontalThumb?.nativeElement) {
			const scrollRatio = element.scrollLeft / (element.scrollWidth - element.clientWidth);
			const maxThumbLeft =
				element.clientWidth - this.horizontalThumb.nativeElement.offsetWidth;
			const thumbLeft = scrollRatio * maxThumbLeft;
			this.horizontalThumb.nativeElement.style.left = thumbLeft + 'px';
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
