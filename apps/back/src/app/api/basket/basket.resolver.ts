import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AccountEntity, BasketService, UserEntity } from '@ets/service';
import { BasketModel } from './model/basket.model';
import { ItemModel } from './model/item.model';
import { UseGuards } from '@nestjs/common';
import { AccountCtx, UserCtx } from '../../decorators/context.decorator';
import { AuthGuard, Roles } from '../../guards/auth.guard';
import { Role } from '../../enums';

@Resolver(() => BasketModel)
@UseGuards(AuthGuard)
@Roles(Role.MANAGER, Role.CLIENT)
export class BasketResolver {
	constructor(private readonly basketService: BasketService) {}

	@Query(() => [BasketModel])
	async baskets(@AccountCtx() account: AccountEntity): Promise<BasketModel[]> {
		return this.basketService.findAllForAccount(account);
	}

	@Query(() => BasketModel, { nullable: true })
	async basket(
		@Args('id') id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel | null> {
		return this.basketService.findOneForAccount(id, account);
	}

	@Mutation(() => BasketModel)
	async createBasket(
		@Args('title') title: string,
		@Args('visible') visible: boolean,
		// @Args('input') input: CreateBasketInput,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel> {
		return this.basketService.create(account, { title, visible });
	}

	@Mutation(() => Boolean)
	/** @deprecated Используйте basketAddItem вместо этого метода */
	async addItemToBasket(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@Args('hitId') hitId: number,
		@Args('qty') qty: number,
		@Args('price') price: number,
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity,
		@Args('avia', { nullable: true }) avia?: boolean,
		@Args('ignoreMultyQty', { nullable: true, defaultValue: false }) ignoreMultyQty?: boolean,
	): Promise<ItemModel> {
		return this.basketService.addItemWithChecks(
			account,
			user,
			basketId,
			offerId,
			hitId,
			qty,
			price,
			avia,
			ignoreMultyQty,
		);
	}

	@Mutation(() => ItemModel)
	async basketAddItem(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@Args('hitId') hitId: number,
		@Args('qty') qty: number,
		@Args('price') price: number,
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity,
		@Args('avia', { nullable: true }) avia?: boolean,
		@Args('ignoreMultyQty', { nullable: true, defaultValue: false }) ignoreMultyQty?: boolean,
	): Promise<ItemModel> {
		return this.basketService.addItemWithChecks(
			account,
			user,
			basketId,
			offerId,
			hitId,
			qty,
			price,
			avia,
			ignoreMultyQty,
		);
	}

	@Mutation(() => Boolean)
	async basketRemoveItem(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		return this.basketService.removeItemFromBasket(account, basketId, offerId);
	}

	@Mutation(() => ItemModel)
	async basketUpdateItem(
		@AccountCtx() account: AccountEntity,
		// @UserCtx() user: UserEntity,
		@Args('itemId') itemId: number,
		@Args('price') price: number,
		@Args('qty') qty: number,
		@Args('avia', { nullable: true }) avia?: boolean,
	): Promise<ItemModel | null> {
		return this.basketService.updateBasketItem(account, itemId, price, qty, avia);
	}
}
