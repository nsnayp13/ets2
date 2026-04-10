import { Resolver, Query, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { AccountCtx, ComponentRightsCtx } from '../../decorators/context.decorator';
import {
	AccountEntity,
	PriceListService,
	PriceListRepository,
	DepartmentEntity,
	PriceTypeEntity,
	MultiplicitySaleTemplateEntity,
	ContractorEntity,
	PriceListUploadStatus,
} from '@ets/service';
import { PriceListOutput } from './model/price-list.output';
import { PricelistCompositeUploadStatus } from './model/pricelist-composite-upload-status.enum';
import { PriceListFilterInput } from './model/price-list-filter.input';
import { PricelistCreateInput } from './dto/pricelist-create.input';
import { PriceListUpdateInput } from './dto/price-list-update.input';
import { UseGuards } from '@nestjs/common';
import { Role } from '../../enums/role.enum';
import { AuthGuard, Roles } from '../../guards/auth.guard';
import { DepartmentOutput } from '../department/department.output';
import { PriceTypeOutput } from './model/price-type.output';
import { MultiplicitySaleTemplateOutput } from './model/multiplicity-sale-template.output';
import { PriceListUploadOutput } from '../price-list-upload/price-list-upload.output';
import { PriceListUploadDataLoader } from './loaders/price-upload.loader';
import { PriceListUploadOutputMapper } from '../price-list-upload/price-list-upload-output.mapper';
import { PriceListUploadFilterInput } from '../price-list-upload/price-list-upload-filter.input';
import { FKDataLoader } from '../loaders/universal.loader';
import { PriceListOutputMapper } from './price-list-output.mapper';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { PriceTypeOutputMapper } from './mappers/price-type-output.mapper';
import { MultiplicitySaleTemplateOutputMapper } from './mappers/multiplicity-sale-template-output.mapper';
import { ContractorOutput } from '../contractor/model/contractor.output';
import { ContractorOutputMapper } from '../contractor/mappers/contractor-output.mapper';
import { PricelistFileService } from './pricelist-file.service';
import { PricelistForceLatestAutoloadEmailPayload } from './model/pricelist-force-latest-autoload-email.payload';

@UseGuards(AuthGuard)
@Roles(Role.MANAGER)
@Resolver(() => PriceListOutput)
export class PricelistResolver {
	constructor(
		private readonly priceListRepository: PriceListRepository,
		private readonly priceListService: PriceListService,
		private readonly priceListUploadDataLoader: PriceListUploadDataLoader,
		private readonly priceListUploadOutputMapper: PriceListUploadOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly priceListOutputMapper: PriceListOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly priceTypeOutputMapper: PriceTypeOutputMapper,
		private readonly multiplicitySaleTemplateOutputMapper: MultiplicitySaleTemplateOutputMapper,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly pricelistFileService: PricelistFileService,
	) {}

	@Query(() => [PriceListOutput])
	async pricelists(
		@Args('filter', { type: () => PriceListFilterInput, nullable: true })
		filter?: PriceListFilterInput,
		@AccountCtx() _account?: AccountEntity,
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
	): Promise<PriceListOutput[]> {
		const hasPricelistViewAll = componentRightsKeys.includes('pricelist_view_all');
		const effectiveFilter = { ...(filter ?? {}) };
		if (!hasPricelistViewAll && (effectiveFilter.typeIds == null || effectiveFilter.typeIds.length === 0)) {
			effectiveFilter.typeIds = [1,4];
		}
		const entities = await this.priceListRepository.filter(effectiveFilter);
		return entities.map(entity => this.priceListOutputMapper.entityToOutput(entity));
	}

	@Query(() => PriceListOutput, { nullable: true })
	async pricelist(@Args('id', { type: () => Int }) id: number): Promise<PriceListOutput | null> {
		const entities = await this.priceListRepository.filter({ ids: [id] });
		return entities[0] ? this.priceListOutputMapper.entityToOutput(entities[0]) : null;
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

	@ResolveField(() => Boolean, { nullable: true })
	async lastUploadOverdue(@Parent() priceList: PriceListOutput): Promise<boolean | null> {
		const updateDays = priceList.updateDays;
		if (updateDays == null || updateDays < 0) {
			return null;
		}
		const entity = await this.priceListUploadDataLoader.lastUpload().load({
			priceListId: priceList.id,
			filter: { status: PriceListUploadStatus.SUCCESS },
		});
		if (!entity?.dateCreate) {
			return true;
		}
		const msPerDay = 86_400_000;
		const daysSinceUpload = (Date.now() - entity.dateCreate.getTime()) / msPerDay;
		return daysSinceUpload > updateDays;
	}

	@ResolveField(() => PricelistCompositeUploadStatus, { nullable: true })
	async uploadCompositeStatus(
		@Parent() priceList: PriceListOutput,
	): Promise<PricelistCompositeUploadStatus | null> {
		const enabled = priceList.status?.toUpperCase() === 'WK';
		if (!enabled) {
			return PricelistCompositeUploadStatus.PricelistDisabled;
		}

		const updateDays = priceList.updateDays;
		if (updateDays == null || updateDays < 0) {
			return PricelistCompositeUploadStatus.NoUpdateInterval;
		}

		const latestAny = await this.priceListUploadDataLoader.lastUpload().load({
			priceListId: priceList.id,
			filter: undefined,
		});

		if (latestAny?.status === PriceListUploadStatus.FAILED) {
			return PricelistCompositeUploadStatus.UploadFailed;
		}
		if (latestAny?.status === PriceListUploadStatus.PROCESSING) {
			return PricelistCompositeUploadStatus.UploadProcessing;
		}

		const successEntity =
			latestAny?.status === PriceListUploadStatus.SUCCESS
				? latestAny
				: await this.priceListUploadDataLoader.lastUpload().load({
						priceListId: priceList.id,
						filter: { status: PriceListUploadStatus.SUCCESS },
					});

		if (!successEntity?.dateCreate) {
			return PricelistCompositeUploadStatus.Overdue;
		}

		const msPerDay = 86_400_000;
		const daysSinceUpload =
			(Date.now() - successEntity.dateCreate.getTime()) / msPerDay;
		return daysSinceUpload > updateDays
			? PricelistCompositeUploadStatus.Overdue
			: PricelistCompositeUploadStatus.UploadOk;
	}

	@ResolveField(() => String, { nullable: true })
	async uploadCompositeOverdueHint(
		@Parent() priceList: PriceListOutput,
	): Promise<string | null> {
		const enabled = priceList.status?.toUpperCase() === 'WK';
		if (!enabled) {
			return null;
		}

		const updateDays = priceList.updateDays;
		if (updateDays == null || updateDays < 0) {
			return null;
		}

		const latestAny = await this.priceListUploadDataLoader.lastUpload().load({
			priceListId: priceList.id,
			filter: undefined,
		});

		if (latestAny?.status === PriceListUploadStatus.FAILED) {
			return null;
		}
		if (latestAny?.status === PriceListUploadStatus.PROCESSING) {
			return null;
		}

		const successEntity =
			latestAny?.status === PriceListUploadStatus.SUCCESS
				? latestAny
				: await this.priceListUploadDataLoader.lastUpload().load({
						priceListId: priceList.id,
						filter: { status: PriceListUploadStatus.SUCCESS },
					});

		if (!successEntity?.dateCreate) {
			return 'Не было ни одной загрузки';
		}

		const msPerDay = 86_400_000;
		const daysSinceUpload =
			(Date.now() - successEntity.dateCreate.getTime()) / msPerDay;
		if (daysSinceUpload <= updateDays) {
			return null;
		}

		const fullDaysOver = Math.max(1, Math.ceil(daysSinceUpload - updateDays));
		return this.formatOverdueDaysHint(fullDaysOver);
	}

	private formatOverdueDaysHint(n: number): string {
		const mod10 = n % 10;
		const mod100 = n % 100;
		let word: string;
		if (mod100 >= 11 && mod100 <= 14) {
			word = 'дней';
		} else if (mod10 === 1) {
			word = 'день';
		} else if (mod10 >= 2 && mod10 <= 4) {
			word = 'дня';
		} else {
			word = 'дней';
		}
		return `Просрочено на ${n} ${word}`;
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

	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() priceList: PriceListOutput): Promise<DepartmentOutput | null> {
		const departmentId = priceList.departmentId;
		if (!departmentId) {
			return null;
		}
		const departmentEntity = await this.fkDataLoader
			.create(DepartmentEntity)
			.load(departmentId);
		return departmentEntity
			? this.departmentOutputMapper.entityToOutput(departmentEntity)
			: null;
	}

	@ResolveField(() => PriceTypeOutput, { nullable: true })
	async type(@Parent() priceList: PriceListOutput): Promise<PriceTypeOutput | null> {
		const typeId = priceList.typeId;
		if (!typeId) {
			return null;
		}
		const typeEntity = await this.fkDataLoader.create(PriceTypeEntity).load(typeId);
		return typeEntity ? this.priceTypeOutputMapper.entityToOutput(typeEntity) : null;
	}

	@ResolveField(() => MultiplicitySaleTemplateOutput, { nullable: true })
	async multiplicitySaleTemplate(
		@Parent() priceList: PriceListOutput,
	): Promise<MultiplicitySaleTemplateOutput | null> {
		const templateId = priceList.multiplicitySaleTemplateId;
		if (!templateId) {
			return null;
		}
		const templateEntity = await this.fkDataLoader
			.create(MultiplicitySaleTemplateEntity)
			.load(templateId);
		return templateEntity
			? this.multiplicitySaleTemplateOutputMapper.entityToOutput(templateEntity)
			: null;
	}

	@ResolveField(() => ContractorOutput, { nullable: true })
	async contractor(@Parent() priceList: PriceListOutput): Promise<ContractorOutput | null> {
		const contractorId = priceList.contractorId;
		if (!contractorId) {
			return null;
		}
		const contractorEntity = await this.fkDataLoader
			.create(ContractorEntity)
			.load(contractorId);
		return contractorEntity
			? this.contractorOutputMapper.entityToOutput(contractorEntity)
			: null;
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

	@Mutation(() => PricelistForceLatestAutoloadEmailPayload)
	async enqueuePricelistForceLatestAutoloadEmail(
		@Args('priceListId', { type: () => Int }) priceListId: number,
		@AccountCtx() _account: AccountEntity,
	): Promise<PricelistForceLatestAutoloadEmailPayload> {
		return this.pricelistFileService.enqueueForceLatestAutoloadEmail(priceListId);
	}
}
