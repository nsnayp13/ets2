import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductQb } from '../product/product.qb';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { AssociatedEntity } from './associated';
import { ProductStockModel } from '../product/product-stock.model';

@Injectable()
export class AssociatedService {
	constructor(
		private em: EntityManager,
		private productQb: ProductQb,
	) {}

	async getWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<ProductStockModel[]> {
		const associated = await this.em
			.getRepository(AssociatedEntity)
			.find({ productMain: product }, { populate: ['product'] });

		if (associated.length === 0) {
			return [];
		}

		const products = await this.productQb
			.create()
			.filter({ ids: Array.from(associated.map(a => a.product.id)) })
			.withBrand()
			.withStockTypes(account.clientAccount.client.department.id)
			.qb.getResult();

		return products.map<ProductStockModel>(p => ({
			id: p.id,
			oem: p.oem,
			brand: p.brand.code,
			name: p.name,
			stockType: p.stockType,
		}));
	}
}
