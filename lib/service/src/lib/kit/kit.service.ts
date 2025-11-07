import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { KitMainEntity } from './kit-main.entity';
import { ProductStockService } from '../product/stock/product-stock.service';
import { KitInterface } from './kit.interface';

@Injectable()
export class KitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(KitMainEntity) private kitMainRepo: EntityRepository<KitMainEntity>,
		private readonly orm: MikroORM,
		private productStockService: ProductStockService,
	) {}

	mapKitMainToKit(kitMain: KitMainEntity): KitInterface {
		return {
			id: kitMain.product.id,
			oem: kitMain.product.oem,
			brand: kitMain.product.brand.code,
			name: kitMain.product.name,
			groupId: kitMain.product.crossGroup.id,
			stockType: kitMain.product.stockType,
			items: kitMain.parts.map(item => ({
				id: item.product.id,
				oem: item.product.oem,
				brand: item.product.brand.code,
				name: item.product.name,
				qty: item.qnt,
				stockType: item.product.stockType,
			})),
		};
	}

	async getKitWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<KitMainEntity[]> {
		const kits = await this.getKitsByProduct(product, true);

		if (kits.length === 0) {
			return [];
		}

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('Account department not found');
		}

		const products = [
			...kits.map(kit => kit.product),
			...kits.flatMap(kit => kit.parts.map(part => part.product)),
		];

		await this.productStockService.updateProductsStockType(products, department.id);

		return kits;
	}

	async getKitsByProduct(
		product: ProductEntity,
		withCrossesKitMain = false,
	): Promise<KitMainEntity[]> {
		if (withCrossesKitMain) {
			const [kitsByProduct, kitsByParts] = await Promise.all([
				this.kitMainRepo.find(
					{
						isVisible: true,
						product: {
							crossGroup: {
								products: {
									kitMain: {
										product,
									},
								},
							},
						},
					},
					{
						populate: ['parts.product.brand', 'product.brand'],
					},
				),
				this.kitMainRepo.find(
					{
						isVisible: true,
						product: {
							crossGroup: {
								products: {
									kitMain: {
										parts: { product },
									},
								},
							},
						},
					},
					{
						populate: ['parts.product.brand', 'product.brand'],
					},
				),
			]);

			// Объединяем результаты, исключая дубликаты по id
			const uniqueKits = new Map<number, KitMainEntity>();
			[...kitsByProduct, ...kitsByParts].forEach(kit => {
				uniqueKits.set(kit.product.id, kit);
			});

			return Array.from(uniqueKits.values());
		}

		const [kitsByProduct, kitsByParts] = await Promise.all([
			this.kitMainRepo.find(
				{
					product,
					isVisible: true,
				},
				{ populate: ['parts.product', 'product'] },
			),
			this.kitMainRepo.find(
				{
					parts: { product },
					isVisible: true,
				},
				{ populate: ['parts.product', 'product'] },
			),
		]);

		// Объединяем результаты, исключая дубликаты по id
		const uniqueKits = new Map<number, KitMainEntity>();
		[...kitsByProduct, ...kitsByParts].forEach(kit => {
			uniqueKits.set(kit.product.id, kit);
		});

		return Array.from(uniqueKits.values());
	}
}
