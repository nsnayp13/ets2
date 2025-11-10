import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductQb } from '../product/product.qb';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { AssociatedEntity } from './associated';
import { ProductStockInterface } from '../product/product-stock.interface';
import { ProductStockService } from '../product/stock/product-stock.service';

@Injectable()
export class AssociatedService {
	constructor(
		private em: EntityManager,
		private productQb: ProductQb,
		private readonly productStockService: ProductStockService,
	) {}

	mapProductToModel(product: ProductEntity): ProductStockInterface {
		return {
			id: product.id,
			oem: product.oem,
			brand: product.brand.code,
			name: product.name,
			stockType: product.stockType,
		};
	}

	async getWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<AssociatedEntity[]> {
		const associated = await this.getByProduct(product);

		if (associated.length === 0) {
			return [];
		}

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('Account department not found');
		}

		await this.productStockService.updateProductsStockType(
			associated.map(a => a.product),
			department.id,
		);

		return associated;
	}

	getByProduct(product: ProductEntity): Promise<AssociatedEntity[]> {
		return this.em
			.getRepository(AssociatedEntity)
			.find({ productMain: product }, { populate: ['product', 'product.brand'] });
	}
}
