import {
	AfterViewInit,
	Component,
	ComponentFactoryResolver,
	Inject,
	PLATFORM_ID,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { LocalStorageService } from '@app/core/services/local-storage.service';
import { UntilDestroy } from '@ngneat/until-destroy';
import { Router } from '@angular/router';
import { ImgComponent } from '@ui/components/img/img.component';
import { CarouselModule } from 'ngx-owl-carousel-o';
import { animate, style, transition, trigger } from '@angular/animations';
import { TBannerComponent } from '@ui/components/t-banner/t-banner.component';
import { DivTableComponent } from '@ui/components/div-table/div-table.component';

@UntilDestroy()
@Component({
	selector: 'app-start',
	imports: [CommonModule, ImgComponent, CarouselModule, TBannerComponent],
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

	constructor(
		private componentFactoryResolver: ComponentFactoryResolver,
		@Inject(PLATFORM_ID) platformId: any,
		private readonly localStorageService: LocalStorageService,
		private readonly router: Router,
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

	carouselOptionsBrands = {
		items: 1,
		loop: true,
		margin: 8,
		nav: false,
		dots: false,
		autoplay: true,
		autoplayTimeout: 3000, // Задержка 3 секунды
		responsiveRefreshRate: 200,
		smartSpeed: 1000,
		animateOut: 'fadeOut',
		animateIn: 'fadeIn',
		responsive: {
			0: { items: 2, autoWidth: false },
			400: { items: 3, autoWidth: false },
			600: { items: 6, autoWidth: false },
			1000: { items: 9, autoWidth: false },
		},
	};
}
