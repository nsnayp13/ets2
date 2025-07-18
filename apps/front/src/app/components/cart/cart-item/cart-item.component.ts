import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { OffersService } from '../../../pages/site/offers-page/offers.service';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { inject } from '@angular/core';

@Component({
	selector: 'ets-cart-item',
	imports: [CommonModule],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;

	private localStorage = inject(LocalStorageService);
	private offersService = inject(OffersService);
	private localStorageSyncService = inject(LocalStorageSyncService);

	onSelect() {
		if (!this.item?.id) return;
		this.localStorage.setItem('basketActiveId', this.item.id);

		const currentProductOffer = this.localStorageSyncService.getProductOffer()();
		if (
			currentProductOffer &&
			typeof currentProductOffer.productId === 'number' &&
			typeof currentProductOffer.hitId === 'number'
		) {
			this.localStorageSyncService.setProductOffer({
				...currentProductOffer,
				basketId: Number(this.item.id),
			});
		} else {
			alert('Сначала выберите товар/позицию, чтобы были заданы productId и hitId!');
		}
	}
}
