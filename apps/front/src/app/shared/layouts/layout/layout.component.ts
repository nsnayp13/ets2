import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../components/header/header.component';
import { fadeAnimation } from '../../../pages/site/animations';
import { FooterComponent } from '../../components/footer/footer.component';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';
import { BackgroundAnimateComponent } from '../../background-animate/background-animate.component';

@Component({
	selector: 'ets-new-layout',
	standalone: true,
	imports: [
		CommonModule,
		RouterOutlet,
		HeaderComponent,
		FooterComponent,
		SliderComponent,
		BackgroundAnimateComponent,
	],
	templateUrl: './layout.component.html',
	styleUrls: ['./layout.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	animations: [fadeAnimation],
})
export class LayoutComponent {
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
