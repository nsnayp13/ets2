import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  HostListener,
  Input, TemplateRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CarouselModule, CarouselComponent } from 'ngx-owl-carousel-o';


@Component({
	selector: 'lib-t-banner',
	imports: [CommonModule, CarouselModule],
	templateUrl: './t-banner.component.html',
	styleUrl: './t-banner.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TBannerComponent implements AfterViewInit {
  constructor(private cdr: ChangeDetectorRef) {}

  @Input() images: { src: string; alt?: string }[] = [];
  @Input() customOptions: any = {};
  @Input() minWidthForUpdate = 768; // Значение по умолчанию (например, 768px) для обновления карусели
  @Input() items: any[] = [];
  @Input() itemTemplate!: TemplateRef<any>;

  currentIndex = 0;

  @ViewChild('owlCarousel') owlCarousel!: CarouselComponent;

  ngAfterViewInit(): void {
    this.refreshCarousel();
  }

  carouselVisible = true;

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    if (window.innerWidth <= this.minWidthForUpdate) {
      this.refreshCarousel();
    }
  }

  private refreshCarousel(): void {
    console.log('minWidthUpdate');

    this.carouselVisible = false;
    setTimeout(() => {
      this.carouselVisible = true;
      this.cdr.detectChanges();
    }, 0);
  }
}
