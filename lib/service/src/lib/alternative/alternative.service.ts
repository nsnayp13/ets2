import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ProductEntity } from '../product/product.entity';
import { AlternativeEntity } from './alternative.entity';
import { AccountEntity } from '../account/account.entity';
import { ProductStockService } from '../product/stock/product-stock.service';
import { AlternativeInterface } from './alternative.interface';

@Injectable()
export class AlternativeService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AlternativeEntity) private alterRepo: EntityRepository<AlternativeEntity>,
		private readonly productStockService: ProductStockService,
	) {}

	mapAlternativeToModel(alter: AlternativeEntity): AlternativeInterface {
		return {
			id: alter.product.id,
			oem: alter.product.oem,
			brand: alter.product.brand.code,
			name: alter.product.name,
			qty: 0,
			stockType: alter.product.stockType,
		};
	}

	async getWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<AlternativeEntity[]> {
		const alters = await this.getByProduct(product);

		if (alters.length === 0) {
			return [];
		}

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('Account department not found');
		}

		await this.productStockService.updateProductsStockType(
			alters.map(alter => alter.product),
			department.id,
		);

		return alters;
	}

	getByProduct(product: ProductEntity) {
		return this.alterRepo.find(
			{
				product: {
					crossGroup: {
						products: {
							alternatives: {
								alternativeGroup: {
									alternatives: { product: { id: product.id } },
								},
							},
						},
					},
				},
			},
			{ populate: ['product.brand'] },
		);
	}
}
