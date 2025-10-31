import { ChangeDetectionStrategy, Component, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartComponent } from '../../../components/cart/cart.component';
import { SidebarComponent } from '@ui/components/sidebar/sidebar.component';
import { OfferItemComponent } from '../../../shared/components/offers-list/item/offer-item.component';
import { CartPageFacade } from './cart-page.facade';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { PointsComponent } from '../../../components/points/points.component';

@Component({
	selector: 'ets-cart-page',
	imports: [
		CommonModule,
		CartComponent,
		SidebarComponent,
		OfferItemComponent,
		TextComponent,
		PointsComponent,
	],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent implements OnDestroy {
	readonly facade = inject(CartPageFacade);

	sidebarWidth = '400px';

	get basketActiveId() {
		return this.facade.basketActiveId;
	}

	get offers() {
		return this.facade.sortedOffers; // Используем отсортированные offers
	}

	get baskets() {
		return this.facade.baskets;
	}

	get totalCartQuantity() {
		// Используем количество товаров из корзины (offers.length)
		return this.facade.offers().length;
	}

	/**
	 * Стабильный ключ для *ngFor: предотвращает переиспользование DOM между разными офферами,
	 * что исключает "перенос" локальных стилей/состояний. Используем уникальный offer.id,
	 * а при его отсутствии — индекс как фоллбек.
	 */
	trackByOfferId = (_: number, offer: { id?: number | string }) => offer?.id ?? _;

	ngOnDestroy() {
		this.facade.destroy();
	}
}
