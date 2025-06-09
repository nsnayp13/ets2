import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ProductEntity } from '../product/product.entity';
import { AlternativeEntity } from './alternative.entity';
import { AccountEntity } from '../account/account.entity';
import { Alternative } from './alternative.model';
import { ProductStockService } from '../product/product-stock.service';

@Injectable()
export class AlternativeService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AlternativeEntity) private alterRepo: EntityRepository<AlternativeEntity>,
		private readonly productStockService: ProductStockService,
	) {}

	async getWithStockType(product: ProductEntity, account: AccountEntity): Promise<Alternative[]> {
		const alters = await this.getByProduct(product);

		if (alters.length === 0) {
			return [];
		}

		await this.productStockService.updateProductsStockType(
			alters.map(alter => alter.product),
			account.clientAccount.client.department.id,
		);

		return alters.map<Alternative>(alter => ({
			id: alter.product.id,
			oem: alter.product.oem,
			brand: alter.product.brand.code,
			name: alter.product.name,
			qty: 0,
			stockType: alter.product.stockType,
		}));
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
