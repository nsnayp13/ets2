import {
	afterNextRender,
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	ElementRef,
	HostListener,
	Input,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Swiper from 'swiper';
import { register } from 'swiper/element/bundle';
import { SwiperOptions } from 'swiper/types';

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

	constructor(private el: ElementRef) {
		afterNextRender(() =>
			setTimeout(() => {
				register();
				if (this.swiperRef?.nativeElement) {
					// Пробрасываем конфиг в web-component <swiper-container>
					Object.assign(this.swiperRef.nativeElement, this.customOptions || {});
					// Инициируем компонент, чтобы применились модули и опции (autoplay/pagination)
					this.swiperRef.nativeElement.initialize?.();
					// Получаем инстанс Swiper для дальнейших вызовов API
					this.swiper = this.swiperRef.nativeElement.swiper;
					// Явно запускаем autoplay, если он задан в конфиге
					if (this.customOptions?.autoplay && this.swiper?.autoplay) {
						this.swiper.autoplay.start();
					}
				}
			}, 100),
		);
	}


	trackById(index: number, item: any): string {
		return item._id || index.toString();
	}

	ngAfterViewInit() {
		this.updateSwiper();
	}

	@HostListener('window:resize', ['$event'])
	onResize() {
		this.updateSwiper();
	}

	updateSwiper() {
		setTimeout(() => {
			this.swiperComponent?.swiper?.update();

			if (this.swiperComponent) {
				this.swiperComponent?.swiper?.update();
			}
		}, 100); 
	}
}
