import { HttpException, NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard } from '../../guards/auth.guard';
import { OfferCalculated } from './offer-calculated.model';
import { EntityManager } from '@mikro-orm/postgresql';

import { CreateRequestContext } from '@mikro-orm/core';
import { HitService } from '../hit/hit.service';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from './offer.service';
import { ProductService } from '../product/product.service';
import { BasketService } from '../order/basket.service';
import { AccountCtx } from '../../decorators/context.decorator';

@Resolver(() => OfferCalculated)
@UseGuards(AuthGuard)
export class OfferCalculatedResolver {
	constructor(
		private readonly em: EntityManager,
		private hitService: HitService,
		private offerService: OfferService,
		private productService: ProductService,
		private basketService: BasketService,
	) {}

	@Query(() => [OfferCalculated])
	@CreateRequestContext()
	async offers(
		@AccountCtx() account: AccountEntity,
		@Args('hitId') hitId: number,
		@Args('productId') productId: number,
		@Args('basketId') basketId: number,
	): Promise<OfferCalculated[]> {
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

		const product = await this.productService.getRepo().findOne(productId);
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		const canHit = await this.hitService.checkHitLimit(account);
		if (!canHit) {
			throw new HttpException(`Hit limit out of available range`, 405);
		}

		return this.offerService.getCalculatedOffers(product, account, basket, hit);
	}
}
