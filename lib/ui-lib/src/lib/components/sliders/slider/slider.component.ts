import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	ElementRef,
	HostListener,
	Inject,
	Input,
	OnInit,
	PLATFORM_ID,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { CarouselModule, CarouselComponent } from 'ngx-owl-carousel-o';

@Component({
	selector: 'lib-slider',
	standalone: true,
	imports: [CommonModule, CarouselModule],
	templateUrl: './slider.component.html',
	styleUrl: './slider.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SliderComponent implements OnInit, AfterViewInit {
	@ViewChild('owlCarousel') owlCarousel!: CarouselComponent;
	@ViewChild('owlCar') owlCar!: CarouselComponent;
	@ViewChild('carousel', { static: false }) carouselRef!: ElementRef;

	@Input() images: { src: string; alt?: string }[] = [];
	@Input() customOptions: any = {};
	@Input() minWidthForUpdate = 768; // Значение по умолчанию (например, 768px) для обновления карусели
	@Input() items: any[] = [];
	@Input() itemTemplate!: TemplateRef<any>;

	carouselVisible = true;
	currentIndex = 0;
	isBrowser = false;

	constructor(
		private cdr: ChangeDetectorRef,
		@Inject(PLATFORM_ID) private platformId: Object,
	) {
		this.isBrowser = isPlatformBrowser(this.platformId);
	}

	ngOnInit() {
		if (!this.isBrowser) return; // избегаем инициализации на сервере
		this.updateCarouselOptions();
	}

	@HostListener('window:resize', ['$event'])
	onResize(): void {
		if (!this.isBrowser) return;
		if (typeof window !== 'undefined' && window.innerWidth <= this.minWidthForUpdate) {
			this.refreshCarousel();
		}
	}

	updateCarouselOptions() {
		this.customOptions = {
			...this.customOptions,
			items: 1, // Максимум 5, но не больше количества элементов
		};
	}

	private refreshCarousel(): void {
		this.carouselVisible = false;
		setTimeout(() => {
			this.carouselVisible = true;
			this.cdr.detectChanges();
		}, 0);
	}

	ngAfterViewInit() {
		if (!this.isBrowser) return;
		this.refreshCarousel();
	}

	onSlideChange() {}
}
