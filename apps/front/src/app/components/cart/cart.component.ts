import { ChangeDetectionStrategy, Component, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartItemComponent } from './cart-item/cart-item.component';
import { BasketStore } from '../../shared/store/basket-store.store';

@Component({
	selector: 'ets-cart',
	imports: [CommonModule, CartItemComponent],
	templateUrl: './cart.component.html',
	styleUrl: './cart.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class CartComponent {
	@Output() selectBasket = new EventEmitter<string>();
	readonly basketStore = inject(BasketStore);
	readonly baskets = this.basketStore.baskets;

	onSelectBasket(id: string) {
		this.selectBasket.emit(id);
	}
}
