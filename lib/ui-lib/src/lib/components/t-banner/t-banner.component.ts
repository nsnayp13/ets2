import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';
import { CarouselModule } from 'ngx-owl-carousel-o';

@Component({
	selector: 'lib-t-banner',
	imports: [CommonModule, ImgComponent, CarouselModule],
	templateUrl: './t-banner.component.html',
	styleUrl: './t-banner.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TBannerComponent {
  items = ['https://siteapi.etsgroup.ru/media/images/site/%D0%91%D0%B0%D0%BD%D0%B5%D1%80%20%D0%9A%D0%9F%D0%9F_3%20(3).jpg',
    'Слайд 2',
    'Слайд 3',
    'Слайд 4'
  ];

  customOptions = {
    items: 1,
    loop: true,
    margin: 10,
    nav: false,
    dots: false,
    autoWidth: true,
    autoHeight: true, // Автоматическая высота
    autoplay: true,  // Автопрокрутка
    autoplayTimeout: 3000, // Задержка 3 секунды
    smartSpeed: 1000, // Плавный переход
    animateOut: 'fadeOut',  // Анимация исчезновения
    animateIn: 'fadeIn',    // Анимация появления
  };

  currentIndex = 0;

  nextSlide() {
    this.currentIndex = (this.currentIndex + 1) % this.items.length;
  }

  prevSlide() {
    this.currentIndex = (this.currentIndex - 1 + this.items.length) % this.items.length;
  }
}
