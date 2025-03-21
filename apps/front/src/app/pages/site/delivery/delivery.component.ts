import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { TBannerComponent } from '@ui/components/t-banner/t-banner.component';

@Component({
	selector: 'ets-delivery',
	imports: [CommonModule, HeadlineComponent, TextComponent, CaptionComponent, TBannerComponent],
	templateUrl: './delivery.component.html',
	styleUrl: './delivery.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryComponent {
  imageBanner = [
    { src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80%20%D0%9A%D0%9F%D0%9F_3%20(3).jpg', alt: 'kpp' },
    { src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_3%20%D0%BF%D0%BE%D0%B7%D0%B8%D1%86%D0%B8%D0%B8.jpg?r=1', alt: 'gift' },
    { src: 'https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80_%D0%B1%D0%BE%D0%BD%D1%83%D1%81%D0%BD%D0%B0%D1%8F%2030.jpg', alt: 'sale' },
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
    }
  };

}
