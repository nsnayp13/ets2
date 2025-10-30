import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { OrderRepository } from './order.repository';

/**
 * Order Service
 *
 * @description Оркестратор бизнес-логики для Order.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class OrderService {
	constructor(
		private readonly em: EntityManager,
		private readonly orderRepo: OrderRepository,
	) {}
}
