import { Injectable } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { Order } from '../entity';
import { ProductEntity } from '../service/product/product.entity';

@Injectable()
export class OrderService {
	constructor(private readonly em: EntityManager) {}

	async getItems(id: number): Promise<Order> {
		return this.em.getRepository(Order).findOneOrFail(id);
	}

	async getById(id: number): Promise<Order> {
		return this.em.getRepository(Order).findOneOrFail(id);
	}

	async getProductsActive(priceId: number): Promise<ProductEntity[]> {
		return this.em.getRepository(ProductEntity).find({
			offers: {
				priceList: { id: priceId },
				isActual: true,
				rest: { $gte: 0 },
				price: { $gte: 500 },
			},
		});
	}

	async getCrosses(products: ProductEntity[]): Promise<ProductEntity[]> {
		return this.em.getRepository(ProductEntity).find({
			crossGroup: {
				id: { $ne: null },
				products: { id: { $in: products.map(p => p.id) } },
			},
		});
	}
}
