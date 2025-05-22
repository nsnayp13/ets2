import { Injectable } from '@nestjs/common';
import { EntityManager, QueryBuilder } from '@mikro-orm/postgresql';

import { ProductEntity } from '../testEntity/product.entity';

@Injectable()
export class ProductQb {
	qb: QueryBuilder<ProductEntity>;

	constructor(private readonly em: EntityManager) {}

	create() {
		this.qb = this.em.createQueryBuilder(ProductEntity);
		return this;
	}
}
