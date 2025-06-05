import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext, LoadStrategy } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { HttpException, NotFoundException, UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';
import { OfferQb } from '../offer/offer.qb';
import { HitEntity } from '../hit/hit.entity';
import { ProductQb } from './product.qb';
import { ProductImage, ProductOffer } from './product-offer.model';
import { KitService } from '../kit/kit.service';
import { AlternativeService } from '../alternative/alternative.service';
import { ComplexReplaceService } from '../complex/complex-replace.service';
import { AssociatedService } from '../associated/associated.service';
import { BasketService } from '../order/basket.service';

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

		const products = await this.productQb
			.create()
			.withStockTypes(account.clientAccount.client.department.id)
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
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('productId') productId: number,
		@Args('hitId') hitId: number,
		@Args('basketId') basketId: number,
	): Promise<ProductOffer> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id, {
			populate: ['clientAccount.client.department', 'clientAccount.client.responsible'],
		});

		if (!account) {
			throw new NotFoundException(`Account with id ${account.id} not found`);
		}
		if (!account.active) {
			throw new HttpException(`Account has no access`, 405);
		}

		const basket = await this.basketService.getRepo().findOne({ id: basketId, account });
		if (!basket) {
			throw new NotFoundException(`Basket with id ${basketId} not found`);
		}

		const hit = await this.hitService.getRepo().findOne({ id: hitId, account });
		if (!hit) {
			throw new NotFoundException(`Hit with id ${hitId} not found`);
		}

		const product = await this.productService
			.getRepo()
			.findOne(productId, { populate: ['brand'] });
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		// const offers = await this.offerQb
		// 	.create()
		// 	.filter({ crossGroupIdOld: product.crossGroupIdOld, inSale: true }).qb;

		const offers = await this.offerService.getCalculatedOffers(product, account, basket, hit);

		const kits = await this.kitService.getKitWithStockType(product, account);
		const alternatives = await this.alternativeService.getWithStockType(product, account);
		const complexReplaces = await this.complexService.getWithStockType(product, account);
		const associated = await this.associatedService.getWithStockType(product, account);
		const imageEntities = await this.productService.getImages(product);

		return {
			product: {
				id: product.id,
				oem: product.oem,
				brand: product.brand.code,
			},
			offers,
			kits,
			alternatives,
			complexReplaces,
			associated,
			images: imageEntities.map<ProductImage>(image => ({
				id: image.id,
				path: image.path,
			})),
		};
	}
}
