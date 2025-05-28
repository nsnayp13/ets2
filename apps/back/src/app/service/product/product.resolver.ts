import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch, StockType } from './product-search.model';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';
import { OfferQb } from '../offer/offer.qb';
import { HitEntity } from '../hit/hit.entity';

@Resolver(() => ProductSearch)
@UseGuards(AuthGuard)
export class ProductResolver {
	constructor(
		private readonly em: EntityManager,
		private productService: ProductService,
		private offerService: OfferService,
		private hitService: HitService,
		private offerQb: OfferQb,
	) {}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistory(
		@Context() ctx: { req: { user: { email: string; id: number } } },
	): Promise<ProductHitHistory[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);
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
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('query') query: string,
	): Promise<ProductSearch[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id, {
			populate: ['clientAccount.client.department', 'clientAccount.client.responsible'],
		});

		if (!account) {
			throw new NotFoundException(`Account with id ${account.id} not found`);
		}

		const productsByOem = await this.productService.searchByOem(query);
		//const accountDepartment = this.clientService.getDepartmentByAccount(account);

		const hit = new HitEntity();
		hit.account = account;
		hit.text = query;
		hit.dateCreate = new Date();
		await this.em.persistAndFlush(hit);

		const res: ProductSearch[] = [];

		for await (const product of productsByOem) {
			let stockType: StockType = StockType.NO_ONE;

			const productInStock = await this.offerQb
				.create()
				.filter({
					productIds: [product.id],
					inSale: true,
					departmentToIds: [account.clientAccount.client.department.id],
					inStock: true,
				})
				.qb.select('id')
				.count();

			if (productInStock) {
				stockType = StockType.PRODUCT_IN_STOCK;
			}

			const productInPartner = await this.offerQb
				.create()
				.filter({
					productIds: [product.id],
					inSale: true,
					departmentToIds: [account.clientAccount.client.department.id],
					inPartner: true,
				})
				.qb.select('id')
				.count();

			if (productInPartner && stockType === StockType.NO_ONE) {
				stockType = StockType.PRODUCT_IN_PARTNER;
			}

			const crossInStock =
				product.crossGroup &&
				(await this.offerQb
					.create()
					.filter({
						excludeProductIds: [product.id],
						crossGroupId: product.crossGroup?.id,
						inSale: true,
						departmentToIds: [account.clientAccount.client.department.id],
						inStock: true,
					})
					.qb.select('id')
					.count())
					? true
					: false;

			if (crossInStock && stockType === StockType.NO_ONE) {
				stockType = StockType.CROSS_IN_STOCK;
			}

			const crossInPartner =
				product.crossGroup &&
				(await this.offerQb
					.create()
					.filter({
						excludeProductIds: [product.id],
						crossGroupId: product.crossGroup?.id,
						inSale: true,
						departmentToIds: [account.clientAccount.client.department.id],
						inPartner: true,
					})
					.qb.select('id')
					.count())
					? true
					: false;

			if (crossInStock && stockType === StockType.NO_ONE) {
				stockType = StockType.CROSS_IN_PARTNER;
			}

			res.push({
				productInStock: productInStock > 0,
				productInPartner: productInPartner > 0,
				crossInStock: crossInStock,
				crossInPartner: crossInPartner,
				brand: product.brand.code,
				hitKey: 'Qwe123',
				hitId: hit.id,
				id: product.id,
				name: product.name,
				oem: product.oem,
				stockType,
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
}
