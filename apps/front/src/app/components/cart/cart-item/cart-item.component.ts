import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { CurrencyFormatPipe } from '../../../shared/pipes/currency-format.pipe';
import { BasketStore } from '../../../shared/store/basket-store.store';

@Component({
	selector: 'ets-cart-item',
	standalone: true,
	imports: [CommonModule, CurrencyFormatPipe],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;

	private basketStore = inject(BasketStore);

	onSelect() {
		if (!this.item?.id) return;
		const basketId = Number(this.item.id);
		this.basketStore.setBasketActiveId(basketId);
	}

	isActiveBasket(): boolean {
		if (!this.item?.id) return false;
		const activeBasketId = this.basketStore.basketActiveId();
		return Number(this.item.id) === activeBasketId;
	}
}
