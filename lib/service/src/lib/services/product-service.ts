import { Injectable } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { Product } from '../entity';

@Injectable()
export class ProductService {
	constructor(private readonly em: EntityManager) {}

	async getById(id: number): Promise<Product> {
		return this.em.getRepository(Product).findOneOrFail(id);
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
