import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { AccountCtx } from '../decorators/context.decorator';
import { AccountEntity, PriceListService, PriceListModel, CreatePricelistDto } from '@ets/service';

@Resolver(() => PriceListModel)
// @UseGuards(AuthGuard)
export class PricelistResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly priceListService: PriceListService,
	) {}

	@Query(() => [PriceListModel])
	@CreateRequestContext()
	async pricelists(@AccountCtx() _account: AccountEntity): Promise<PriceListModel[]> {
		return this.priceListService.findAll();
	}

	@Query(() => PriceListModel)
	@CreateRequestContext()
	async pricelist(
		@Args('id', { type: () => Int }) id: number,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListModel> {
		return this.priceListService.findOne(id);
	}

	@Mutation(() => PriceListModel)
	@CreateRequestContext()
	async createPricelist(
		@Args('input') input: CreatePricelistDto,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListModel> {
		return this.priceListService.createPricelist(input);
	}
}
