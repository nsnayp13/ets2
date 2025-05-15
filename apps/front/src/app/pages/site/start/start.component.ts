import {
	AfterViewInit,
	Component,
	ComponentFactoryResolver,
	inject,
	Inject,
	PLATFORM_ID,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { UntilDestroy } from '@ngneat/until-destroy';
import { ImgComponent } from '@ui/components/img/img.component';
import { CarouselModule } from 'ngx-owl-carousel-o';
import { animate, style, transition, trigger } from '@angular/animations';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { SwiperOptions } from 'swiper/types';
import { ContactsTabsComponent } from '../../../shared/modules/contacts-tabs/contacts-tabs.component';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';
import { ContactsStore } from '../contacts/services/contacts.signal-store';

@UntilDestroy()
@Component({
	selector: 'app-start',
	imports: [
		CommonModule,
		ImgComponent,
		CarouselModule,
		SwiperComponent,
		ContactsTabsComponent,
		SliderComponent,
	],
	templateUrl: './start.component.html',
	styleUrl: './start.component.css',
	animations: [
		trigger('slideAnimation', [
			transition(':enter', [
				style({ opacity: 0 }),
				animate('500ms ease-out', style({ opacity: 1 })),
			]),
			transition(':leave', [animate('500ms ease-in', style({ opacity: 0 }))]),
		]),
	],
})
export class StartComponent implements AfterViewInit {
	@ViewChild('table', { read: ViewContainerRef }) table!: ViewContainerRef;
	isBrowser: boolean | undefined;
	public loading = false;

	store = inject(ContactsStore);

	users = this.store.users;
	partnersWithUsers = this.store.partnersWithUsers;

	constructor(
		private componentFactoryResolver: ComponentFactoryResolver,
		@Inject(PLATFORM_ID) platformId: any,
	) {
		this.isBrowser = isPlatformBrowser(platformId);

		this.loading = true;
	}

	ngAfterViewInit() {
		if (this.isBrowser) {
			this.loadTableUserExt();
		}
	}

	async loadTableUserExt() {
		// const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component.ts');
		const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component');

		const userExtComponent = this.componentFactoryResolver.resolveComponentFactory(
			dynamicImportUserExt.UserExtComponent,
		);

		this.table?.clear();
		const userExtComponentRef = this.table?.createComponent(userExtComponent);
	}

	imageBanner = [
		{
			id: '1',
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80%20%D0%9A%D0%9F%D0%9F_3%20(3).jpg',
			alt: 'kpp',
		},
		{
			id: '2',
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_3%20%D0%BF%D0%BE%D0%B7%D0%B8%D1%86%D0%B8%D0%B8.jpg?r=1',
			alt: 'gift',
		},
		{
			id: '3',
			src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg',
			alt: 'sale',
		},
	];

	imageBrands = [
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg1.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg2.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg3.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg4.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg5.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg6.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg7.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg8.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'brand' },
	];

	carouselOptionsBanner = {
		items: 1,
		loop: true,
		nav: false,
		dots: false,
		autoplay: true,
		autoplayTimeout: 6000, // Задержка 3 секунды
		smartSpeed: 1000,
		animateOut: 'fadeOut',
		animateIn: 'fadeIn',
		responsive: {
			0: { items: 1, autoWidth: false },
		},
	};

	swiperOptionsBrands: SwiperOptions = {
		slidesPerView: 1,
		spaceBetween: 10,
		pagination: {
			clickable: true,
		},
		breakpoints: {
			'@0.00': {
				slidesPerView: 1,
				spaceBetween: 10,
			},
			'@0.75': {
				slidesPerView: 2,
				spaceBetween: 20,
			},
			'@1.00': {
				slidesPerView: 3,
				spaceBetween: 40,
			},
			'@1.50': {
				slidesPerView: 4,
				spaceBetween: 50,
			},
		},
	};

	// Для тестирования
	modalOpen = false;

	handleSave() {}

	openModal() {
		this.modalOpen = true;
	}
}
