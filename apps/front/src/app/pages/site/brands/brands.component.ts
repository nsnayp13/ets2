import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '@ui/components/card/card.component';
import { TagComponent } from '@ui/components/tag/tag.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ActivatedRoute } from '@angular/router';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { Brand } from './brands.service';

@Component({
	selector: 'ets-brands',
	imports: [
		CommonModule,
		CardComponent,
		TagComponent,
		ImgComponent,
		HeadlineComponent,
		SwiperComponent,
	],
	templateUrl: './brands.component.html',
	styleUrl: './brands.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandsComponent implements OnInit {
	brands: Brand[] = [];

	constructor(private route: ActivatedRoute) {}

	ngOnInit() {
		this.brands = this.route.snapshot.data['brands'];
	}

	swiperOptionsBrands = {
		slidesPerView: 1,
		spaceBetween: 12,
		loop: true,
		autoplay: {
			delay: 3000,
			disableOnInteraction: false,
		},
		pagination: {
			clickable: true,
		},
		breakpoints: {
			0: {
				slidesPerView: 1,
			},
			360: {
				slidesPerView: 1,
			},
			400: {
				slidesPerView: 2,
			},
			600: {
				slidesPerView: 3,
			},
		},
	};
}
