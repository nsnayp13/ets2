import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '@ui/components/card/card.component';
import { TagComponent } from '@ui/components/tag/tag.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { ActivatedRoute } from '@angular/router';

@Component({
	selector: 'ets-brands',
	imports: [
		CommonModule,
		CardComponent,
		TagComponent,
		ImgComponent,
		CaptionComponent,
		HeadlineComponent,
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
}
