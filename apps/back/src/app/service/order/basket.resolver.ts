import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity } from '../account/account.entity';
import { BasketService } from './basket.service';
import { BasketModel } from './basket.model';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { CreateRequestContext, EntityManager } from '@mikro-orm/core';

@Resolver(() => BasketModel)
@UseGuards(AuthGuard)
export class BasketResolver {
	constructor(
		private readonly basketService: BasketService,
		private readonly em: EntityManager,
	) {}

	@Query(() => [BasketModel])
	@CreateRequestContext()
	async baskets(@AccountCtx() account: AccountEntity): Promise<BasketModel[]> {
		return this.basketService.findAllForAccount(account);
	}

	@Query(() => BasketModel, { nullable: true })
	@CreateRequestContext()
	async basket(
		@Args('id') id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel | null> {
		return this.basketService.findOneForAccount(id, account);
	}

	@Mutation(() => BasketModel)
	@CreateRequestContext()
	async createBasket(
		@Args('title') title: string,
		@Args('visible') visible: boolean,
		// @Args('input') input: CreateBasketInput,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel> {
		return this.basketService.create(account, { title, visible });
	}

	@Mutation(() => Boolean)
	@CreateRequestContext()
	async addItemToBasket(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@Args('hitId') hitId: number,
		@Args('qty') qty: number,
		@Args('price') price: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		return this.basketService.addItem(account, basketId, offerId, hitId, qty, price);
	}
}
