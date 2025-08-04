import { ChangeDetectionStrategy, Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartItemComponent } from './cart-item/cart-item.component';
import { BasketModel, OfferCalculated } from '@common/back-gql/graphql';

@Component({
	selector: 'ets-cart',
	imports: [CommonModule, CartItemComponent],
	templateUrl: './cart.component.html',
	styleUrl: './cart.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class CartComponent {
	@Input({ required: true }) baskets!: BasketModel[];
	@Input() offers: OfferCalculated[] = [];
	@Output() selectBasket = new EventEmitter<string>();

	onSelectBasket(id: string) {
		this.selectBasket.emit(id);
	}

	// Количество товаров в корзине
	get totalItemsCount(): number {
		return this.offers.length;
	}
}
