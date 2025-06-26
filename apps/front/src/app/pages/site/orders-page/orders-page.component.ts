import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdersStore } from './services/orders.signal-store';
import { OrderComponent } from '../../../components/order/order.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { PaginationComponent } from '@ui/components/pagination/pagination.component';
import { OrdersService } from './services/orders.service';

@Component({
	selector: 'ets-orders-page',
	imports: [CommonModule, OrderComponent, HeadlineComponent, PaginationComponent],
	templateUrl: './orders-page.component.html',
	styleUrl: './orders-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent implements OnInit {
	store = inject(OrdersStore);
	orders = this.store.orders;

	constructor(private ordersService: OrdersService) {}

	ngOnInit() {
		this.ordersService.initQuery();
		this.ordersService.refetch();
	}
}
