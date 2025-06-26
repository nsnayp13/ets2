import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdersStore } from './services/orders.signal-store';
import { OrderComponent } from '../../../components/order/order.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { PaginationComponent } from '@ui/components/pagination/pagination.component';
import { OrdersService } from './services/orders.service';
import { SessionService } from '../../../core/services/session.service';

@Component({
	selector: 'ets-orders-page',
	imports: [CommonModule, OrderComponent, HeadlineComponent, PaginationComponent],
	templateUrl: './orders-page.component.html',
	styleUrl: './orders-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPageComponent {
	store = inject(OrdersStore);
	ordersService = inject(OrdersService);
	sessionService = inject(SessionService);

	orders = this.store.orders;

	constructor() {
		this.ordersService.initQuery();

		effect(() => {
			// Перезапускает эффект при изменении сессии (например, при смене пользователя)
			this.sessionService.getSession();
			// Обновляем список заказов
			this.ordersService.refetch();
		});
	}
}
