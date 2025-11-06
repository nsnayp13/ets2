import {
	ChangeDetectionStrategy,
	Component,
	AfterViewInit,
	OnDestroy,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { CardComponent } from '@ui/components/card/card.component';
import { ImageModule } from 'primeng/image';
import { GalleriaModule } from 'primeng/galleria';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { Fancybox } from '@fancyapps/ui';
import '@fancyapps/ui/dist/fancybox/fancybox.css';
import { LoyaltyService } from '../../shared/services/loyalty.service';
import { LoyaltyStore } from '../../shared/signal-store/loyalty.signal-store';
import { environment } from '../../../environments/environment';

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
	private loyaltyService = inject(LoyaltyService);
	private loyaltyStore = inject(LoyaltyStore);

	loyaltyItems = this.loyaltyStore.items;
	apiUrlImages = environment.apiUrlImages;

	constructor() {
		this.loyaltyService.initQuery();
	}

	getGalleryItems(images: Array<{ path: string }> | undefined): Array<{ src: string }> {
		if (!images || images.length === 0) return [];
		return images
			.filter(img => img.path)
			.map(img => ({
				src: `${this.apiUrlImages}/${img.path}`,
			}));
	}

	ngAfterViewInit(): void {
		Fancybox.bind("[data-fancybox='points-gallery']");
	}

	ngOnDestroy(): void {
		Fancybox.destroy();
	}
}
