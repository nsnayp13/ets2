import {
  afterNextRender, AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA, ElementRef, HostListener,
  Input,
  TemplateRef, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Swiper from 'swiper';
import { register } from 'swiper/element/bundle';
import { SwiperOptions } from 'swiper/types';

@Component({
	selector: 'lib-swiper',
	imports: [CommonModule],
	templateUrl: './swiper.component.html',
	styleUrl: './swiper.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	standalone: true,
})
export class SwiperComponent implements AfterViewInit {
	@Input() items: any[] = [];
	@Input() itemTemplate!: TemplateRef<any>;
	@Input() options: Record<string, any> = {};
	@Input() customOptions: SwiperOptions | undefined;
	@Input() centeredSlideContent: boolean = true;

	@ViewChild('swiperRef')
	swiperRef: ElementRef | undefined;

	@ViewChild(SwiperComponent) swiperComponent?: SwiperComponent;
	swiper?: Swiper;

	constructor(private el: ElementRef) {
		afterNextRender(() =>
			setTimeout(() => {
				register();
				Object.assign(this.swiperRef?.nativeElement, this.customOptions);
				this.swiper = this.swiperRef?.nativeElement.swiper;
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
		console.log('onResize swipe');
		this.updateSwiper();
	}

	updateSwiper() {
		setTimeout(() => {
			console.log('updateSwiper this.swiperComponent', this.swiperComponent);
			this.swiperComponent?.swiper?.update();

			if (this.swiperComponent) {
				console.log('swiperComponent.swiper.updateSwiper');
				this.swiperComponent?.swiper?.update();
			}
		}, 100);
	}
}
