import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Collection, MikroORM } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { KitEntity } from './kit.entity';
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
			groupId: kitMain.product.crossGroup?.id ?? 0,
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

	/**
	 * Перезагружает все части (parts) для каждого комплекта отдельным запросом.
	 * После find по фильтру parts коллекция содержит только совпавшие строки; здесь подставляем полный список.
	 */
	private async reloadAllParts(kitMains: KitMainEntity[]): Promise<void> {
		if (kitMains.length === 0) return;
		const kitIds = kitMains.map(km => km.product.id);
		const allParts = await this.em.find(
			KitEntity,
			{ kitMain: { product: { id: { $in: kitIds } } } },
			{ populate: ['product.brand', 'kitMain.product'] },
		);
		const byKitId = new Map<number, KitEntity[]>();
		for (const p of allParts) {
			const kitId = p.kitMain.product.id;
			if (!byKitId.has(kitId)) byKitId.set(kitId, []);
			byKitId.get(kitId)!.push(p);
		}
		for (const km of kitMains) {
			const items = byKitId.get(km.product.id) ?? [];
			// Заменяем коллекцию в памяти (полный список частей), не вызываем remove — в БД ничего не трогаем
			km.parts = new Collection(km, items);
		}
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
		// Как в siteapi: при withCrosses ищем комплекты, у которых главный товар ЛЮБОЙ из кросс-группы (не только наш продукт)
		if (withCrossesKitMain && product.crossGroup != null) {
			const crossGroupRef = product.crossGroup;
			const [kitsByProduct, kitsByParts] = await Promise.all([
				this.kitMainRepo.find(
					{
						isVisible: true,
						product: { crossGroup: crossGroupRef },
					},
					{
						populate: ['parts.product.brand', 'product.brand'],
					},
				),
				this.kitMainRepo.find(
					{
						isVisible: true,
						parts: { product: { crossGroup: crossGroupRef } },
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

			const result = Array.from(uniqueKits.values());
			if (result.length > 0) {
				await this.reloadAllParts(result);
				await this.em.populate(result, ['product.brand', 'product.crossGroup']);
			}
			return result;
		}

		// Без cross group или product без группы: только комплекты, где наш продукт напрямую главный или в частях (как siteapi getCrosses = [product])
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

		const result = Array.from(uniqueKits.values());
		if (result.length > 0) {
			await this.reloadAllParts(result);
			await this.em.populate(result, ['product.brand', 'product.crossGroup']);
		}
		return result;
	}
}
