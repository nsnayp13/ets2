import { ChangeDetectionStrategy, Component, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { CardComponent } from '@ui/components/card/card.component';
import { ImageModule } from 'primeng/image';
import { GalleriaModule } from 'primeng/galleria';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { Fancybox } from '@fancyapps/ui';
import '@fancyapps/ui/dist/fancybox/fancybox.css';

@Component({
	selector: 'ets-points',
	imports: [
		CommonModule,
		TextComponent,
		CardComponent,
		ImageModule,
		GalleriaModule,
		SwiperComponent,
	],
	templateUrl: './points.component.html',
	styleUrl: './points.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PointsComponent implements AfterViewInit, OnDestroy {
	images: string[] = [
		'https://siteapi.etsgroup.ru/media/images/meetings/17618257794e1c25af0da6dbbf9173171ef1927f82.png',
		'https://siteapi.etsgroup.ru/media/images/meetings/1692007522d87cd5d73d3f9e80eef89ccfc5f047a2.png',
		'https://siteapi.etsgroup.ru/media/images/meetings/173432968161cccaa9f08311e23bd7705e702d9607.webp',
	];
	// Подготовленный один раз массив для lib-swiper (избегаем пересоздания массива на каждом CD)
	galleryItems = this.images.map(src => ({ src }));
	ngAfterViewInit(): void {
		Fancybox.bind("[data-fancybox='points-gallery']");
	}

	ngOnDestroy(): void {
		Fancybox.destroy();
	}
}
