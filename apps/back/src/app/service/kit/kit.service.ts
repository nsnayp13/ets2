import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { KitMainEntity } from './kit-main.entity';
import { Kit } from './kit.model';
import { ProductStockService } from '../product/product-stock.service';

@Injectable()
export class KitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(KitMainEntity) private kitMainRepo: EntityRepository<KitMainEntity>,
		private readonly orm: MikroORM,
		private productStockService: ProductStockService,
	) {}

	async getKitWithStockType(product: ProductEntity, account: AccountEntity): Promise<Kit[]> {
		const kits = await this.getKitsByProduct(product, true);

		if (kits.length === 0) {
			return [];
		}

		const products = [
			...kits.map(kit => kit.product),
			...kits.flatMap(kit => kit.parts.getItems().map(part => part.product)),
		];

		await this.productStockService.updateProductsStockType(
			products,
			account.clientAccount.client.department.id,
		);

		return kits.map<Kit>(kit => ({
			id: kit.product.id,
			oem: kit.product.oem,
			brand: kit.product.brand.code,
			name: kit.product.name,
			groupId: kit.product.crossGroup.id,
			stockType: kit.product.stockType,
			items: kit.parts.getItems().map(item => ({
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
