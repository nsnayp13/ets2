import { HttpException, NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { AccountEntity, HitService, OfferService, ProductService, BasketService } from '@ets/service';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { OfferCalculated } from './offer-calculated.model';
import { ProductInCatalogsDataLoader } from './loaders/product-in-catalogs.loader';

@Resolver(() => OfferCalculated)
@UseGuards(AuthGuard)
export class OfferCalculatedResolver {
	constructor(
		private hitService: HitService,
		private offerService: OfferService,
		private productService: ProductService,
		private basketService: BasketService,
		private productInCatalogsLoader: ProductInCatalogsDataLoader,
	) {}

	@ResolveField(() => Boolean, { nullable: true })
	async inCatalogs(@Parent() offer: OfferCalculated): Promise<boolean> {
		const productId = offer.productId;
		if (productId == null) return false;
		return this.productInCatalogsLoader.inCatalogs().load(productId);
	}

	@Query(() => [OfferCalculated])
	async offersCalculated(
		@AccountCtx() account: AccountEntity,
		@Args('hitId') hitId: number,
		@Args('productId') productId: number,
		@Args('basketId', { nullable: true }) basketId?: number,
		@Args('pricelistIds', { type: () => [Number], nullable: true }) pricelistIds?: number[],
		@Args('inStock', { type: () => Boolean, nullable: true }) inStock?: boolean,
		@Args('productIdOnly', { type: () => Number, nullable: true }) productIdOnly?: number,
	): Promise<OfferCalculated[]> {
		if (!account.active) {
			throw new HttpException(`Account has no access`, 405);
		}

		// Временно закомментировано: basketItem приходит через overlay из BasketStore на фронте — не загружаем basket
		const [hit, product] = await Promise.all([
			// basketId ? this.basketService.getRepo().findOne({ id: basketId, account }) : null,
			this.hitService.getRepo().findOne({ id: hitId, account }),
			this.productService.getRepo().findOne(productId),
		]);

		if (!hit) {
			throw new NotFoundException(`Hit with id ${hitId} not found`);
		}

		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		const canHit = await this.hitService.checkHitLimit(account);
		if (!canHit) {
			throw new HttpException(`Hit limit out of available range`, 405);
		}

		return this.offerService.getCalculatedOffers({
			product,
			account,
			// basket, // Временно закомментировано: basketItem через overlay на фронте
			basket: undefined,
			pricelistIds,
			inStock,
			productIdOnly,
			hitId,
		});
	}
}
