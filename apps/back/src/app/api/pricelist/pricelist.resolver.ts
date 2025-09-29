import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity, PriceListService } from '@ets/service';
import { PriceListModel } from './model/price-list.model';
import { CreatePricelistDto } from './dto/create-pricelist.dto';
import { UpdatePricelistDto } from './dto/update-pricelist.dto';
import { UseGuards } from '@nestjs/common';
import { Role } from '../../enums/role.enum';
import { AuthGuard, Roles } from '../../guards/auth.guard';

@UseGuards(AuthGuard)
@Roles(Role.MANAGER)
@Resolver(() => PriceListModel)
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

	@Mutation(() => PriceListModel)
	@CreateRequestContext()
	async createPricelistIn1C(
		@Args('id', { type: () => Int }) id: number,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListModel> {
		return this.priceListService.createIn1C(id);
	}

	@Mutation(() => PriceListModel)
	@CreateRequestContext()
	async updatePricelist(
		@Args('input') input: UpdatePricelistDto,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListModel> {
		return this.priceListService.updatePricelist(input);
	}
}
