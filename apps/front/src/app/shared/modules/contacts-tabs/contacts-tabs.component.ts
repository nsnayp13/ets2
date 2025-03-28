import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ILocation } from '@app/shared/modules/contacts-tabs/contacts-tabs.interface';
import { CardComponent } from '@ui/components/card/card.component';
import { of } from 'rxjs';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';

@Component({
	selector: 'ets-contacts-tabs',
	imports: [CommonModule, TabsComponent, SliderComponent, CardComponent],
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
				schedule: 'Пн-Пт: 9:00 - 19:00, Сб-Вс: 10:00 - 18:00',
			},
			contacts: [
				{
					name: 'Иван Петров',
          photo: 'https://old.etsgroup.ru/img/7777.jpg',
					phone: '+7 (900) 123-45-67',
				},
				{
					name: 'Мария Иванова',
          photo: 'https://old.etsgroup.ru/img/7777.jpg',
					phone: '+7 (900) 987-65-43',
				},
			],
			mapLinks: 'https://yandex.ru/map-widget/v1/-/CKRvAJZ~',
		},
		{
			city: 'Москва',
			address: {
				street: 'ул. Арбат, 20',
				schedule: 'Пн-Пт: 8:00 - 20:00, Сб-Вс: 9:00 - 19:00',
			},
			contacts: [
				{
					name: 'Сергей Смирнов',
          photo: 'https://old.etsgroup.ru/img/7777.jpg',
					phone: '+7 (495) 555-55-55',
				},
			],
			mapLinks:
				'https://yandex.ru/map-widget/v1/?um=constructor%3A2580f8579208781599aa0dfb407e0a2dbc2e1c2c7ca1ad1d5e95050a78a74128&amp;source=constructor',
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
		{ name: 'Алексей Лобанов', src: 'https://old.etsgroup.ru/img/7777.jpg', alt: 'brand' },
		{ name: 'Владимир Пикулёв', src: 'https://old.etsgroup.ru/img/10951.jpg', alt: 'brand' },
		{ name: 'Денис Александров', src: 'https://old.etsgroup.ru/img/10053.jpg', alt: 'brand' },
		{ name: 'Евгений Авраменко', src: 'https://old.etsgroup.ru/img/16909.jpg', alt: 'brand' },
    { name: 'Алексей Лобанов', src: 'https://old.etsgroup.ru/img/7777.jpg', alt: 'brand' },
    { name: 'Алексей Лобанов', src: 'https://old.etsgroup.ru/img/7777.jpg', alt: 'brand' },
  ];

  carouselOptions(): any {
    if (this.managers.length > 0) {
      return this.carouselOptionsBrands  = {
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
      };
    }

  }


  protected readonly of = of;
}
