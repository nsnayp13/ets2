import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartStore } from '../../shared/store/cart-store/cart-store.store';

@Component({
	selector: 'ets-cart',
	imports: [CommonModule],
	templateUrl: './cart.component.html',
	styleUrl: './cart.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class CartComponent {
	readonly cartStore = inject(CartStore);

	// Прямой доступ к сигналам
	readonly items = this.cartStore.items;
	readonly totalPrice = this.cartStore.totalPrice;

	addExampleItem() {
		this.cartStore.addItem({
			productId: 'p1',
			name: 'Товар 1',
			price: 100,
			quantity: 1,
		});
	}

	removeItem(productId: string) {
		console.log('test');
		this.cartStore.removeItem(productId);
	}

	clearCart() {
		this.cartStore.clearCart();
	}
}
