import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { OrderEntity } from './order.entity';

@Injectable()
export class OrderService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(OrderEntity) private orderRepo: EntityRepository<OrderEntity>,
		private readonly orm: MikroORM,
	) {}

	getRepo() {
		return this.orderRepo;
	}

	async findAll(): Promise<OrderEntity[]> {
		return this.orderRepo.findAll();
	}
}
