import { Injectable } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { Order } from '../entity';

@Injectable()
export class OrderService {
	constructor(private readonly em: EntityManager) {}

	async getItems(id: number): Promise<Order> {
		return this.em.getRepository(Order).findOneOrFail(id);
	}

	async getById(id: number): Promise<Order> {
		return this.em.getRepository(Order).findOneOrFail(id);
	}

	async getProductsActive(priceId: number): Promise<Product[]> {
		return this.em.getRepository(Product).find({
			offers: {
				priceList: { id: priceId },
				isActual: true,
				rest: { $gte: 0 },
				price: { $gte: 500 },
			},
		});
	}

	async getCrosses(products: Product[]): Promise<Product[]> {
		return this.em.getRepository(Product).find({
			crossGroup: {
				id: { $ne: null },
				products: { id: { $in: products.map(p => p.id) } },
			},
		});
	}
}
