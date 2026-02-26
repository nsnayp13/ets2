import { ChangeDetectionStrategy, Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../components/header/header.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';
import { CityModalComponent } from '../../components/city-modal/city-modal.component';
import { CitySignalStore } from '../../../layout/site-layout/stores';

@Component({
	selector: 'ets-new-layout',
	standalone: true,
	imports: [
		CommonModule,
		RouterOutlet,
		HeaderComponent,
		FooterComponent,
		SliderComponent,
		NgOptimizedImage,
		CityModalComponent,
	],
	templateUrl: './layout.component.html',
	styleUrls: ['./layout.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent implements OnInit {
	private readonly cityStore = inject(CitySignalStore);
	private readonly platformId = inject(PLATFORM_ID);

	ngOnInit(): void {
		if (isPlatformBrowser(this.platformId)) {
			void this.cityStore.loadAndDetect();
		}
	}
	imageBanner = [
		{
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80%20%D0%9A%D0%9F%D0%9F_3%20(3).jpg',
			alt: 'kpp',
		},
		{
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_3%20%D0%BF%D0%BE%D0%B7%D0%B8%D1%86%D0%B8%D0%B8.jpg?r=1',
			alt: 'gift',
		},
		{
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg',
			alt: 'sale',
		},
	];

	carouselOptionsBanner = {
		items: 1,
		loop: true,
		nav: false,
		dots: false,
		autoplay: true,
		autoplayTimeout: 3000, // Задержка 3 секунды
		smartSpeed: 1000,
		animateOut: 'fadeOut',
		animateIn: 'fadeIn',
		responsive: {
			0: { items: 1, autoWidth: false },
		},
	};
}
