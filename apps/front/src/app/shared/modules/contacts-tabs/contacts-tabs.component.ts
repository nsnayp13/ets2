import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ILocation } from '@app/shared/modules/contacts-tabs/contacts-tabs.interface';
import { CardComponent } from '@ui/components/card/card.component';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { SwiperOptions } from 'swiper/types';
import { LucideAngularModule } from 'lucide-angular';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { ImgComponent } from '@ui/components/img/img.component';


@Component({
	selector: 'ets-contacts-tabs',
	imports: [
		CommonModule,
		TabsComponent,
		CardComponent,
		SwiperComponent,
		LucideAngularModule,
		ButtonComponent,
		ImgComponent,
	],
	templateUrl: './contacts-tabs.component.html',
	styleUrl: './contacts-tabs.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsTabsComponent {
	public carouselOptionsBrands: any;

	constructor(private sanitizer: DomSanitizer) {
		this.checkScreenSize();
	}

	locations: ILocation[] = [
		{
			city: 'Новосибирск',
			address: {
				street: 'ул. Ленина, 10',
				warehouse: 'ул.пушкина, 101111',
				office: 'ул.пушкина, 101111',
				phone: '+7 (495) 555-55-55',
				email: 'test@email.com',
				schedule: 'Пн-Пт: 9:00 - 19:00, Сб-Вс: 10:00 - 18:00',
			},
      managers: [
        { name: 'Алексей Лобанов',
          src: 'https://old.etsgroup.ru/img/7777.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',

        },
        { name: 'Владимир Пикулёв',
          src: 'https://old.etsgroup.ru/img/10951.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',

        },
        {
          name: 'Денис Александров',
          src: 'https://old.etsgroup.ru/img/10053.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',

        },
        {
          name: 'Евгений Авраменко',
          src: 'https://old.etsgroup.ru/img/16909.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',
        },
        {
          name: 'Алексей Лобанов', src: 'https://old.etsgroup.ru/img/7777.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',
        },
        {
          name: 'Алексей Лобанов',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',
          src: 'https://old.etsgroup.ru/img/7777.jpg',

        },
      ],
			mapLinks: 'https://yandex.ru/map-widget/v1/-/CKRvAJZ~',
		},
		{
			city: 'Москва',
			address: {
				street: 'ул. Арбат, 20',
				phone: '+7 (495) 555-55-55',
				email: 'test@email.com',
				schedule: 'Пн-Пт: 8:00 - 20:00, Сб-Вс: 9:00 - 19:00',
			},
      managers: [
        { name: 'Алексей Лобанов 2',
          src: 'https://old.etsgroup.ru/img/7777.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',

        },
        { name: 'Владимир Пикулёв 2',
          src: 'https://old.etsgroup.ru/img/10951.jpg',
          phone: '+7 (495) 555-55-55',
          email: 'test@email.com',

        }
      ],
      mapLinks:
				'https://yandex.ru/map-widget/v1/-/CCUUA0cZ~C',
		},
	];

	sanitizeUrl(url: string): SafeResourceUrl {
		return this.sanitizer.bypassSecurityTrustResourceUrl(url);
	}

	isDesktop = true;
	isContactVisible = true;

	ngOnInit() {
		window.addEventListener('resize', this.checkScreenSize.bind(this));
		this.carouselOptions();
	}

	ngOnDestroy() {
		window.removeEventListener('resize', this.checkScreenSize.bind(this));
	}

	checkScreenSize() {
		this.isDesktop = window.innerWidth > 768;
	}

	toggleContactVisibility() {
		this.isContactVisible = !this.isContactVisible;
	}

	public managers: any = [
		{ name: 'Алексей Лобанов',
      photo: 'https://old.etsgroup.ru/img/7777.jpg',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',

    },
		{ name: 'Владимир Пикулёв',
      photo: 'https://old.etsgroup.ru/img/10951.jpg',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',

    },
		{
      name: 'Денис Александров',
      photo: 'https://old.etsgroup.ru/img/10053.jpg',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',

    },
		{
      name: 'Евгений Авраменко',
      photo: 'https://old.etsgroup.ru/img/16909.jpg',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',

    },
		{
      name: 'Алексей Лобанов', photo: 'https://old.etsgroup.ru/img/7777.jpg',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',

    },
		{
      name: 'Алексей Лобанов',
      phone: '+7 (495) 555-55-55',
      email: 'test@email.com',
      photo: 'https://old.etsgroup.ru/img/7777.jpg',

    },
	];

	carouselOptions(): any {
		if (this.managers.length > 0) {
			return (this.carouselOptionsBrands = {
				items: 8,
				loop: true,
				margin: 12,
				nav: false,
				dots: false,
				autoplay: true,
				autoplayTimeout: 3000,
				responsiveRefreshRate: 200,
				smartSpeed: 1000,
				animateOut: 'fadeOut',
				animateIn: 'fadeIn',
				responsive: {
					0: { items: 1, autoWidth: false },
					360: { items: 1, autoWidth: false },
					400: { items: 2, autoWidth: false },
					600: { items: 3, autoWidth: false },
				},
			});
		}
	}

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
}



