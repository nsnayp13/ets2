import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';
import { OfferQb } from '../offer/offer.qb';
import { HitEntity } from '../hit/hit.entity';
import { ProductQb } from './product.qb';
import { ProductOffer } from './product-offer.model';
import { KitService } from '../kit/kit.service';
import { AlternativeService } from '../alternative/alternative.service';
import { ComplexReplaceService } from '../complex/complex-replace.service';
import { AssociatedService } from '../associated/associated.service';
import { BasketService } from '../order/basket.service';
import { AccountCtx } from '../../decorators/context.decorator';
import { ProductStockService } from './product-stock.service';
import { Field, InputType, ObjectType } from '@nestjs/graphql';

@InputType()
export class PartNumberSearchInput {
	@Field()
	part_number: string;

	@Field({ nullable: true })
	brand?: string;
}

@ObjectType()
export class PartNumberSearchResult {
	@Field()
	part_number: string;

	@Field({ nullable: true })
	brand?: string;

	@Field(() => ProductSearch, { nullable: true })
	found?: ProductSearch;
}

@Resolver(() => ProductSearch)
@UseGuards(AuthGuard)
export class ProductResolver {
	constructor(
		private readonly em: EntityManager,
		private productService: ProductService,
		private offerService: OfferService,
		private hitService: HitService,
		private offerQb: OfferQb,
		private productQb: ProductQb,
		private kitService: KitService,
		private alternativeService: AlternativeService,
		private complexService: ComplexReplaceService,
		private associatedService: AssociatedService,
		private basketService: BasketService,
		private productStockService: ProductStockService,
	) {}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistory(@AccountCtx() account: AccountEntity): Promise<ProductHitHistory[]> {
		const hits = await this.hitService.getRepo().find(
			{ account, product: { $ne: null } },
			{
				limit: 10,
				orderBy: { id: 'desc' },
				populate: ['product.brand'],
			},
		);
		return hits.map<ProductHitHistory>(hit => ({
			id: hit.id,
			name: hit.product.name,
			brand: hit.product.brand.code,
			oem: hit.product.oem,
			productId: hit.product.id,
			dateCreate: hit.dateCreate,
		}));
	}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistoryByUser(
		@AccountCtx() account: AccountEntity,
	): Promise<ProductHitHistory[]> {
		const hits = await this.hitService.getRepo().find(
			{ account, product: { $ne: null } },
			{
				limit: 10,
				orderBy: { id: 'desc' },
				populate: ['product.brand'],
			},
		);
		return hits.map<ProductHitHistory>(hit => ({
			id: hit.id,
			name: hit.product.name,
			brand: hit.product.brand.code,
			oem: hit.product.oem,
			productId: hit.product.id,
			dateCreate: hit.dateCreate,
		}));
	}

	@Query(() => [ProductSearch])
	@CreateRequestContext()
	async productSearch(
		@AccountCtx() account: AccountEntity,
		@Args('query') query: string,
	): Promise<ProductSearch[]> {
		const loadedAccount = await this.em.findOneOrFail(
			AccountEntity,
			{ id: account.id },
			{ populate: ['clientAccount.client.department'] },
		);

		const products = await this.productQb
			.create()
			.withStockTypes(loadedAccount.clientAccount.client.department.id)
			.withBrand()
			.filterOem(query)
			.filterActiveBrand()
			.qb.getResult();

		const hit = new HitEntity();
		hit.account = account;
		hit.text = query;
		hit.dateCreate = new Date();
		await this.em.persistAndFlush(hit);

		const res: ProductSearch[] = [];

		for await (const product of products) {
			res.push({
				brand: product.brand.code,
				hitKey: 'Qwe123',
				hitId: hit.id,
				id: product.id,
				name: product.name,
				oem: product.oem,
				stockType: product.stockType,
				total: await this.offerQb
					.create()
					.filter({
						productIds: [product.id],
						inSale: true,
					})
					.qb.select('id')
					.count(),
			});
		}

		return res;
	}

	@Query(() => ProductOffer)
	@CreateRequestContext()
	async productOffer(
		@AccountCtx() account: AccountEntity,
		@Args('productId') productId: number,
		@Args('hitId') hitId: number,
		@Args('basketId', { nullable: true }) basketId?: number,
	): Promise<ProductOffer> {
		return this.productService.productOffer(account, productId, hitId, basketId);
	}

	@Query(() => [PartNumberSearchResult])
	@CreateRequestContext()
	async productSearchByPartNumbers(
		@AccountCtx() account: AccountEntity,
		@Args('items', { type: () => [PartNumberSearchInput] }) items: PartNumberSearchInput[],
	): Promise<PartNumberSearchResult[]> {
		const loadedAccount = await this.em.findOneOrFail(
			AccountEntity,
			{ id: account.id },
			{ populate: ['clientAccount.client.department'] },
		);
		const results: PartNumberSearchResult[] = [];

		for (const item of items) {
			const qb = this.productQb
				.create()
				.withStockTypes(loadedAccount.clientAccount.client.department.id)
				.withBrand()
				.filterOem(item.part_number)
				.filterActiveBrand();

			if (item.brand) {
				qb.filterBrand(item.brand);
			}

			const products = await qb.qb.getResult();

			const hit = new HitEntity();
			hit.account = account;
			hit.text = item.part_number;
			hit.dateCreate = new Date();
			await this.em.persistAndFlush(hit);

			const result: PartNumberSearchResult = {
				part_number: item.part_number,
				brand: item.brand,
			};

			if (products.length > 0) {
				const product = products[0];
				result.found = {
					brand: product.brand.code,
					hitKey: 'Qwe123',
					hitId: hit.id,
					id: product.id,
					name: product.name,
					oem: product.oem,
					stockType: product.stockType,
					total: await this.offerQb
						.create()
						.filter({
							productIds: [product.id],
							inSale: true,
						})
						.qb.select('id')
						.count(),
				};
			}

			results.push(result);
		}

		return results;
	}
}
