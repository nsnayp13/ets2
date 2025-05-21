import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdersStore } from './services/orders.signal-store';
import { OrderComponent } from '../../../components/order/order.component';

@Component({
	selector: 'ets-orders-page',
	imports: [CommonModule, OrderComponent],
	templateUrl: './orders-page.component.html',
	styleUrl: './orders-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {
	store = inject(OrdersStore);
	orders = this.store.orders;
}
