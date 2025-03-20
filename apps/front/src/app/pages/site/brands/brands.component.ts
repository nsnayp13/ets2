import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '@ui/components/card/card.component';
import { TagComponent } from '@ui/components/tag/tag.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ActivatedRoute } from '@angular/router';
import { TBannerComponent } from '@ui/components/t-banner/t-banner.component';

@Component({
	selector: 'ets-brands',
	imports: [
		CommonModule,
		CardComponent,
		TagComponent,
		ImgComponent,
		HeadlineComponent,
		TBannerComponent,
	],
	templateUrl: './brands.component.html',
	styleUrl: './brands.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandsComponent implements OnInit {
	brands: any[] = [];

	constructor(private route: ActivatedRoute) {}

	ngOnInit() {
		this.brands = this.route.snapshot.data['brands'];
		console.log('this.brands', this.brands);
	}

  carouselOptionsBrands = {
    items: 1,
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
    }
  };
}
