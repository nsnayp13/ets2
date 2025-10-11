import { Resolver, Query, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity, PriceListService, PriceListFields, PriceListEntity } from '@ets/service';
import { PriceListOutput } from './model/price-list.output';
import { PricelistCreateInput } from './dto/pricelist-create.input';
import { PriceListUpdateInput } from './dto/price-list-update.input';
import { UseGuards } from '@nestjs/common';
import { Role } from '../../enums/role.enum';
import { AuthGuard, Roles } from '../../guards/auth.guard';
import { PartnerOutput } from '../partner/partner.output';
import { PriceTypeOutput } from './model/price-type.output';
import { MultiplicitySaleTemplateOutput } from './model/multiplicity-sale-template.output';
import { PriceListUploadOutput } from '../price-list-upload/price-list-upload.output';
import { PriceListUploadDataLoader } from './loaders/price-upload.loader';
import { PriceListUploadOutputMapper } from '../price-list-upload/price-list-upload-output.mapper';
import { PriceListUploadFilterInput } from '../price-list-upload/price-list-upload-filter.input';

@UseGuards(AuthGuard)
@Roles(Role.MANAGER)
@Resolver(() => PriceListOutput)
export class PricelistResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly priceListService: PriceListService,
		private readonly priceListUploadDataLoader: PriceListUploadDataLoader,
		private readonly priceListUploadOutputMapper: PriceListUploadOutputMapper,
	) {}

	/** Должно мапиться через мапер, нелоьзя возвращать entity*/
	@Query(() => [PriceListOutput])
	async pricelists(@AccountCtx() _account: AccountEntity) {
		const data = this.em
			.getRepository(PriceListEntity)
			.findAll({ populate: ['type', 'multiplicitySaleTemplate', 'department'] });
		return data;
	}

	/** Должно мапиться через мапер, нелоьзя возвращать entity*/
	@Query(() => PriceListOutput)
	async pricelist(@Args('id', { type: () => Int }) id: number) {
		const data = this.em
			.getRepository(PriceListEntity)
			.findOne(id, { populate: ['type', 'multiplicitySaleTemplate', 'department'] });
		return data;
	}

	@ResolveField(() => Int)
	departmentId(@Parent() priceList: PriceListFields): number {
		return priceList.department?.id ?? priceList.departmentId;
	}

	@ResolveField(() => PriceListUploadOutput, { nullable: true })
	async lastUpload(
		@Parent() priceList: PriceListOutput,
		@Args('filter', { nullable: true }) filter?: PriceListUploadFilterInput | null,
	): Promise<PriceListUploadOutput> {
		const entity = await this.priceListUploadDataLoader.lastUpload().load({
			priceListId: priceList.id,
			filter,
		});
		return entity ? this.priceListUploadOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => [PriceListUploadOutput], { nullable: true })
	async uploads(
		@Parent() priceList: PriceListOutput,
		@Args('filter', { nullable: true }) filter?: PriceListUploadFilterInput | null,
	): Promise<PriceListUploadOutput[]> {
		const entities = await this.priceListUploadDataLoader.uploads().load({
			priceListId: priceList.id,
			filter,
		});
		return entities.map(e => this.priceListUploadOutputMapper.entityToOutput(e));
	}

	@ResolveField(() => Int, { nullable: true })
	async offersCount(@Parent() priceList: PriceListOutput): Promise<number> {
		return this.priceListUploadDataLoader.offersCount().load({
			priceListId: priceList.id,
		});
	}

	@ResolveField(() => String, { nullable: true })
	async orderSum(@Parent() priceList: PriceListOutput): Promise<string> {
		return this.priceListUploadDataLoader.orderSum().load({
			priceListId: priceList.id,
		});
	}

	@ResolveField(() => PartnerOutput, { nullable: true })
	department(@Parent() priceList: PriceListFields): PartnerOutput | null {
		return priceList.department ?? null;
	}

	@ResolveField(() => Int)
	typeId(@Parent() priceList: PriceListFields): number {
		return priceList.type?.id ?? null;
	}

	@ResolveField(() => PriceTypeOutput, { nullable: true })
	type(@Parent() priceList: PriceListFields): PriceTypeOutput | null {
		return priceList.type ?? null;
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

	@Mutation(() => PriceListOutput)
	async createPricelist(
		@Args('input') input: PricelistCreateInput,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListOutput> {
		return this.priceListService.createPricelist(input);
	}

	@Mutation(() => PriceListOutput)
	async createPricelistIn1C(
		@Args('id', { type: () => Int }) id: number,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListOutput> {
		return this.priceListService.createIn1C(id);
	}

	@Mutation(() => PriceListOutput)
	async updatePricelist(
		@Args('input') input: PriceListUpdateInput,
		@AccountCtx() _account: AccountEntity,
	): Promise<PriceListOutput> {
		return this.priceListService.updatePricelist(input);
	}
}
