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
	PLATFORM_ID,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import Swiper from 'swiper';
import { register } from 'swiper/element/bundle';
import { SwiperOptions } from 'swiper/types';

// Статический флаг для глобальной регистрации Swiper
let swiperRegistered = false;

@Component({
	selector: 'lib-swiper',
	imports: [CommonModule],
	templateUrl: './swiper.component.html',
	styleUrl: './swiper.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	standalone: true,
}) 
export class SwiperComponent implements AfterViewInit {
	@Input() items: any[] = [];
	@Input() itemTemplate!: TemplateRef<any>;
	@Input() options: Record<string, any> = {};
	@Input() customOptions: SwiperOptions | undefined;
	@Input() centeredSlideContent = true;

	@ViewChild('swiperRef')
	swiperRef: ElementRef | undefined;

	@ViewChild(SwiperComponent) swiperComponent?: SwiperComponent;
	swiper?: Swiper;
	isBrowser = false;

	constructor(
		private el: ElementRef,
		private cdr: ChangeDetectorRef,
		@Inject(PLATFORM_ID) private platformId: object,
	) {
		this.isBrowser = isPlatformBrowser(this.platformId);

		// Регистрируем Swiper один раз глобально только на клиенте
		// Регистрация должна быть синхронной, чтобы custom elements были доступны при рендеринге
		if (this.isBrowser && !swiperRegistered && typeof window !== 'undefined') {
			register();
			swiperRegistered = true;
		}
	}


	trackById(index: number, item: any): string {
		return item._id || index.toString();
	}

	ngAfterViewInit() {
		if (!this.isBrowser) return;
		
		// Инициализируем Swiper после того, как ViewChild доступен
		// Так как компонент загружается через @defer, он уже на клиенте
		setTimeout(() => {
			if (this.swiperRef?.nativeElement) {
				const element = this.swiperRef.nativeElement;
				
				// Пробрасываем конфиг в web-component <swiper-container>
				if (this.customOptions) {
					Object.assign(element, this.customOptions);
				}
				
				// Инициируем компонент, чтобы применились модули и опции (autoplay/pagination)
				if (element.initialize) {
					element.initialize();
				}
				
				// Получаем инстанс Swiper для дальнейших вызовов API
				this.swiper = element.swiper;
				
				// Явно запускаем autoplay, если он задан в конфиге
				if (this.customOptions?.autoplay && this.swiper?.autoplay) {
					this.swiper.autoplay.start();
				}
				
				this.cdr.markForCheck();
			}
		}, 100);
	}

	@HostListener('window:resize', ['$event'])
	onResize() {
		if (!this.isBrowser) return;
		this.updateSwiper();
	}

	updateSwiper() {
		if (!this.isBrowser) return;
		setTimeout(() => {
			if (this.swiper) {
				this.swiper.update();
			}
		}, 100); 
	}
}
