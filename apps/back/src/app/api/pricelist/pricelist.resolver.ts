import { Resolver, Query, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity, PriceListService, PriceListFields } from '@ets/service';
import { PriceListModel } from './model/price-list.model';
import { CreatePricelistDto } from './dto/create-pricelist.dto';
import { UpdatePricelistDto } from './dto/update-pricelist.dto';
import { UseGuards } from '@nestjs/common';
import { Role } from '../../enums/role.enum';
import { AuthGuard, Roles } from '../../guards/auth.guard';
import { PartnerOutput } from '../partner/partner.output';
import { PriceTypeOutput } from './model/price-type.output';
import { MultiplicitySaleTemplateOutput } from './model/multiplicity-sale-template.output';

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

	@ResolveField(() => Int)
	partnerId(@Parent() priceList: PriceListFields): number {
		return priceList.partner?.id ?? priceList.partnerId;
	}

	@ResolveField(() => PartnerOutput, { nullable: true })
	partner(@Parent() priceList: PriceListFields): PartnerOutput | null {
		return priceList.partner ?? null;
	}

	@ResolveField(() => Int)
	type(@Parent() priceList: PriceListFields): number {
		return priceList.typeEntity?.id ?? priceList.type;
	}

	@ResolveField(() => PriceTypeOutput, { nullable: true })
	typeEntity(@Parent() priceList: PriceListFields): PriceTypeOutput | null {
		return priceList.typeEntity ?? null;
	}

	@ResolveField(() => Int)
	multiplicitySaleTemplateId(@Parent() priceList: PriceListFields): number {
		return priceList.multiplicitySaleTemplate?.id ?? priceList.multiplicitySaleTemplateId;
	}

	@ResolveField(() => MultiplicitySaleTemplateOutput, { nullable: true })
	multiplicitySaleTemplate(
		@Parent() priceList: PriceListFields,
	): MultiplicitySaleTemplateOutput | null {
		return priceList.multiplicitySaleTemplate ?? null;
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
