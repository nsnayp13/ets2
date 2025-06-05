import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { KitEntity } from './kit.entity';
import { KitMainEntity } from './kit-main.entity';
import { ProductEntity } from '../product/product.entity';
import { Kit } from './kit.model';
import { ProductQb } from '../product/product.qb';
import { AccountEntity } from '../account/account.entity';

@Injectable()
export class KitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(KitEntity) private kitRepo: EntityRepository<KitEntity>,
		@InjectRepository(KitMainEntity) private kitMainRepo: EntityRepository<KitMainEntity>,
		private readonly orm: MikroORM,
		private productQb: ProductQb,
	) {}

	async getKitWithStockType(product: ProductEntity, account: AccountEntity): Promise<Kit[]> {
		const kits = await this.getKitsByProduct(product, true);

		if (kits.length === 0) {
			return [];
		}

		//await this.em.clear();

		const productIds = new Set<number>();

		kits.forEach(kit => {
			productIds.add(kit.product.id);
			kit.parts.map(i => {
				productIds.add(i.product.id);
			});
		});

		const products = await this.productQb
			.create()
			.filter({ ids: Array.from(productIds) })
			.withStockTypes(account.clientAccount.client.department.id).qb;

		kits.forEach(kit => {
			kit.product.stockType = products.find(p => p.id === kit.product.id).stockType;
			kit.parts.map(i => {
				i.product.stockType = products.find(p => p.id === i.product.id).stockType;
			});
		});

		// const kits = await this.kitQb
		// 	.create()
		// 	.filter(productId, [account.clientAccount.client.department.id])
		// 	.qb.getResult();

		return kits.map<Kit>(kit => ({
			id: kit.product.id,
			oem: kit.product.oem,
			brand: kit.product.brand.code,
			name: kit.product.name,
			groupId: kit.product.crossGroup.id,
			stockType: kit.product.stockType,
			items: kit.parts.map(item => ({
				id: item.product.id,
				oem: item.product.oem,
				brand: item.product.brand.code,
				name: item.product.name,
				qty: item.qnt,
				stockType: item.product.stockType,
			})),
		}));
	}

	getKitsByProduct(product: ProductEntity, withCrossesKitMain = false) {
		// для обычных пользаков найдем только вхождения, а для сотрудников кросы комплектов
		if (withCrossesKitMain) {
			return this.kitMainRepo.find(
				{
					product: {
						crossGroup: {
							products: {
								kitMain: {
									$or: [{ product }, { parts: { product } }],
									isVisible: true,
								},
							},
						},
					},
				},
				{ populate: ['parts.product.brand', 'product.brand'] },
			);
		}
		return this.kitMainRepo.find(
			{
				$or: [{ product }, { parts: { product } }],
				isVisible: true,
			},
			{ populate: ['parts.product', 'product'] },
		);
	}
}
