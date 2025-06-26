import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdersStore } from './services/orders.signal-store';
import { OrderComponent } from '../../../components/order/order.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { PaginationComponent } from '@ui/components/pagination/pagination.component';
import { OrdersService } from './services/orders.service';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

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

	constructor(
		private ordersService: OrdersService,
		private router: Router,
	) {}

	ngOnInit() {
		this.ordersService.getAll();

		// Рефетч при каждом заходе на страницу
		this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
			this.ordersService.refetch();
		});
	}
}
