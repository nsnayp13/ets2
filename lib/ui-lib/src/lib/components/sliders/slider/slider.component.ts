import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef,
  HostListener,
  Input, OnInit,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CarouselModule, CarouselComponent } from 'ngx-owl-carousel-o';


@Component({
	selector: 'lib-slider',
	imports: [CommonModule, CarouselModule],
	templateUrl: './slider.component.html',
	styleUrl: './slider.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SliderComponent implements OnInit, AfterViewInit {
  @ViewChild('owlCarousel') owlCarousel!: CarouselComponent;
  @ViewChild('owlCar') owlCar!: CarouselComponent;
  @ViewChild('carousel', { static: false }) carouselRef!: ElementRef;

  @Input() images: { src: string; alt?: string }[] = [];
  @Input() customOptions: any = {};
  @Input() minWidthForUpdate = 768; // Значение по умолчанию (например, 768px) для обновления карусели
  @Input() items: any[] = [];
  @Input() itemTemplate!: TemplateRef<any>;

  carouselVisible = true;
  currentIndex = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.updateCarouselOptions()
  }

  @HostListener('window:resize', ['$event'])
  onResize(): void {

    // Для тестирования адаптивности в браузере
    if (window.innerWidth <= this.minWidthForUpdate) {
      this.refreshCarousel();
    }
  }

  updateCarouselOptions() {
    this.customOptions = {
      ...this.customOptions,
      items: 1 // Максимум 5, но не больше количества элементов
    };
  }

  private refreshCarousel(): void {
    this.carouselVisible = false;
    setTimeout(() => {
      this.carouselVisible = true;
      this.cdr.detectChanges();
    }, 0);
  }

  ngAfterViewInit() {
    this.refreshCarousel();
  }

  onSlideChange() {
    console.log('onSlideChange');
  }
}
