import { Injectable } from '@angular/core';
import { OrdersService } from './orders.service';

@Injectable({ providedIn: 'root' })
export class OrdersUseCase {
	constructor(private service: OrdersService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getOrders();
	}
}
