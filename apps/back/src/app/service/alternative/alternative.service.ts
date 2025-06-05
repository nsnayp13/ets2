import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ProductEntity } from '../product/product.entity';
import { AlternativeEntity } from './alternative.entity';
import { AccountEntity } from '../account/account.entity';
import { ProductQb } from '../product/product.qb';
import { Alternative } from './alternative.model';

@Injectable()
export class AlternativeService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AlternativeEntity) private alterRepo: EntityRepository<AlternativeEntity>,
		private readonly productQb: ProductQb,
	) {}

	async getWithStockType(product: ProductEntity, account: AccountEntity): Promise<Alternative[]> {
		const alters = await this.getByProduct(product);

		if (alters.length > 0) {
			const productIds = new Set<number>();

			alters.forEach(alter => {
				productIds.add(alter.product.id);
			});

			const products = await this.productQb
				.create()
				.filter({ ids: Array.from(productIds) })
				.withStockTypes(account.clientAccount.client.department.id).qb;

			alters.forEach(alter => {
				alter.product.stockType = products.find(p => p.id === alter.product.id).stockType;
			});

			return alters.map<Alternative>(kit => ({
				id: kit.product.id,
				oem: kit.product.oem,
				brand: kit.product.brand.code,
				name: kit.product.name,
				qty: 0,
				stockType: kit.product.stockType,
			}));
		}
		return [];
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
