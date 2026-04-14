import { Query, Resolver, Args, Int, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import {
	LoyaltyRepository,
	LoyaltyService,
	LoyaltyProductService,
	AccountEntity,
	LoyaltyProductEntity,
	DepartmentMapEntity,
	DepartmentEntity,
	FileEntity,
	CompanyEntity,
	UserEntity,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { LoyaltyOutput } from './model/loyalty.output';
import { LoyaltyFilterInput } from './model/loyalty-filter.input';
import { LoyaltyCreateInput } from './model/loyalty-create.input';
import { LoyaltyUpdateInput } from './model/loyalty-update.input';
import { LoyaltyOutputMapper } from './mappers/loyalty-output.mapper';
import { LoyaltyBrandRateOutput } from './model/loyalty-brand-rate.output';
import { LoyaltyBrandRateOutputMapper } from './mappers/loyalty-brand-rate-output.mapper';
import { LoyaltyBrandRateDataLoader } from './loaders/loyalty-brand-rate.loader';
import { LoyaltyProductOutput } from './model/loyalty-product.output';
import { LoyaltyProductOutputMapper } from './mappers/loyalty-product-output.mapper';
import { LoyaltyAccountCtxOutput } from './model/loyalty-account-ctx.output';
import { AccountCtx, ComponentRightsCtx, RoleCtx } from '../../decorators/context.decorator';
import { ForbiddenException, NotFoundException, UseGuards } from '@nestjs/common';
import { Role } from '../../enums/role.enum';
import { AuthGuard } from '../../guards/auth.guard';
import { CompanyLoyaltyScopeDataLoader } from '../company/loaders/company-loyalty-scope.loader';
import { CompanyOzonScopeDataLoader } from '../company/loaders/company-ozon-scope.loader';
import { CompanyHasLoyaltyDataLoader } from '../company/loaders/company-has-loyalty.loader';
import { LoyaltyReportStatDto } from './dto/loyalty-report-stat.dto';
import { LoyaltyOrderStatOutput } from './model/loyalty-order-stat.output';
import { CompanyOutput } from '../company/model/company.output';
import { CompanyOutputMapper } from '../company/mappers/company-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { DepartmentOutput } from '../department/department.output';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { LoyaltyProductParamDto } from './dto/loyalty-product-param.dto';
import { LoyaltyProductParamOrderStatLoader } from './loaders/loyalty-product-param-order-stat.loader';
import { LoyaltyProductCreateInput } from './model/loyalty-product-create.input';
import { LoyaltyProductUpdateInput } from './model/loyalty-product-update.input';
import { FKDataLoader } from '../loaders/universal.loader';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';

@Resolver(() => LoyaltyOutput)
@UseGuards(AuthGuard)
export class LoyaltyResolver {
	constructor(
		private readonly loyaltyRepository: LoyaltyRepository,
		private readonly loyaltyService: LoyaltyService,
		private readonly loyaltyProductService: LoyaltyProductService,
		private readonly loyaltyOutputMapper: LoyaltyOutputMapper,
		private readonly loyaltyBrandRateOutputMapper: LoyaltyBrandRateOutputMapper,
		private readonly loyaltyBrandRateDataLoader: LoyaltyBrandRateDataLoader,
		private readonly loyaltyProductOutputMapper: LoyaltyProductOutputMapper,
		private readonly companyLoyaltyScopeDataLoader: CompanyLoyaltyScopeDataLoader,
		private readonly companyOzonScopeDataLoader: CompanyOzonScopeDataLoader,
		private readonly companyHasLoyaltyDataLoader: CompanyHasLoyaltyDataLoader,
		private readonly em: EntityManager,
	) {}

	@Query(() => LoyaltyAccountCtxOutput, {
		name: 'loyaltyAccountCtx',
		description:
			'Контекст бонусной программы для текущего аккаунта (доступные баллы, подключена ли программа)',
	})
	async loyaltyAccountCtx(
		@AccountCtx() account: AccountEntity,
	): Promise<LoyaltyAccountCtxOutput> {
		const company = account.company;
		if (!company) {
			return { hasLoyalty: false, availablePoints: 0 };
		}
		const companyId = typeof company === 'object' ? company.id : company;
		const [loyaltyScope, ozonScope, hasLoyalty] = await Promise.all([
			this.companyLoyaltyScopeDataLoader.loyaltyScope().load(companyId),
			this.companyOzonScopeDataLoader.ozonScope().load(companyId),
			this.companyHasLoyaltyDataLoader.hasLoyalty().load(companyId),
		]);
		const availablePoints = loyaltyScope + ozonScope;
		return {
			hasLoyalty,
			availablePoints,
		};
	}

	@Query(() => [LoyaltyOutput], {
		name: 'loyalties',
		description: 'Получение списка лояльностей с фильтрацией',
	})
	async loyalties(
		@Args('filter', { type: () => LoyaltyFilterInput, nullable: true })
		filter?: LoyaltyFilterInput,
	): Promise<LoyaltyOutput[]> {
		const entities = await this.loyaltyRepository.filter(filter || {});
		return entities.map(entity => this.loyaltyOutputMapper.entityToOutput(entity));
	}

	@Query(() => LoyaltyOutput, { nullable: true })
	async loyalty(@Args('id', { type: () => Int }) id: number): Promise<LoyaltyOutput | null> {
		return (await this.loyalties({ ids: [id] }))[0] || null;
	}

	@Query(() => LoyaltyProductOutput, {
		nullable: true,
		description: 'Один продукт лояльности по id для формы редактирования',
	})
	async loyaltyProduct(
		@Args('id', { type: () => Int }) id: number,
	): Promise<LoyaltyProductOutput | null> {
		const entity = await this.loyaltyProductService.findOne(String(id));
		if (!entity) return null;
		return this.loyaltyProductOutputMapper.entityToOutput(entity);
	}

	@Query(() => [LoyaltyProductOutput], {
		name: 'loyaltyProductsAccountCtx',
		description: 'Получение продуктов лояльности для аккаунта',
	})
	async loyaltyProductsAccountCtx(
		@AccountCtx() account: AccountEntity,
	): Promise<LoyaltyProductOutput[]> {
		// Популируем account с client и department
		const department = account.department;
		if (!department) {
			throw new Error('no department found for account');
		}

		// Получаем Москву (id = 1)
		const moscowDepartment = await this.em.findOne(DepartmentEntity, { id: 1 });

		// Получаем список департаментов: если есть warehouseCode, то все департаменты с таким же warehouseCode + Москва
		let departments: DepartmentEntity[] = [];
		if (department.warehouseCode) {
			const departmentsByWarehouse = await this.em.find(DepartmentEntity, {
				warehouseCode: department.warehouseCode,
			});
			departments = [...departmentsByWarehouse];
		} else {
			departments = [department];
		}

		// Добавляем Москву в список департаментов
		if (moscowDepartment) {
			departments.push(moscowDepartment);
		}

		const departmentIds = departments.map(d => d.id);

		// Загружаем карту департаментов для вычисления сроков доставки
		const departmentMap = await this.em.find(
			DepartmentMapEntity,
			{},
			{ populate: ['from', 'to'] },
		);

		const srokFromMoscow = departmentMap.find(
			d => d.from.id === 1 && d.to.id === department.id,
		)?.srok;

		// Загружаем продукты лояльности со всеми связями через populate
		// Фильтруем по enabled = true (как в старой логике)
		const products = await this.em
			.createQueryBuilder(LoyaltyProductEntity)
			.leftJoinAndSelect('images', 'images')
			.leftJoinAndSelect('loyaltyProductParams', 'loyaltyProductParams')
			.leftJoinAndSelect('loyaltyProductParams.product', 'product')
			.leftJoinAndSelect('product.loyaltyOffers', 'offers')
			.leftJoinAndSelect('offers.department', 'department')
			.leftJoinAndSelect('product.brand', 'brand')
			.where({ enabled: true })
			.orderBy({ selfmade: 'DESC', price: 'DESC' })
			.getResult();

		// Преобразуем Entity в Output через маппер
		return products.map(product =>
			this.loyaltyProductOutputMapper.entityToOutput(
				product,
				srokFromMoscow,
				department.id,
				departmentIds,
			),
		);
	}

	@Query(() => [LoyaltyReportStatDto])
	async loyaltyReportStat(
		@AccountCtx() _account: AccountEntity,
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
		@RoleCtx() role?: Role,
	): Promise<LoyaltyReportStatDto[]> {
		if (!componentRightsKeys.includes('souvenirReportAccess')) {
			throw new ForbiddenException('Нет доступа к отчёту по наличию сувенирки');
		}
		if (role !== Role.MANAGER && role !== Role.ADMIN) {
			throw new ForbiddenException('Доступ только для роли менеджера');
		}
		return await this.loyaltyService.getReportStat();
	}

	@Query(() => [LoyaltyOrderStatOutput])
	async loyaltyReportOrderStat(
		@AccountCtx() _account: AccountEntity,
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
		@RoleCtx() role?: Role,
	): Promise<LoyaltyOrderStatOutput[]> {
		if (!componentRightsKeys.includes('souvenirReportAccess')) {
			throw new ForbiddenException('Нет доступа к отчёту заказов сувенирки');
		}
		if (role !== Role.MANAGER && role !== Role.ADMIN) {
			throw new ForbiddenException('Доступ только для роли менеджера');
		}
		if (!period || !Array.isArray(period) || period.length !== 2 || !period[0] || !period[1]) {
			throw new Error('Период должен быть массивом из двух дат!');
		}
		const start = new Date(period[0]);
		start.setUTCHours(0, 0, 0, 0);
		const end = new Date(period[1]);
		end.setUTCHours(23, 59, 59, 999);
		const periodFilter = { period: [start, end] as [Date, Date] };
		const rows = await this.loyaltyService.loyaltyReportOrderStat(periodFilter);
		return rows as LoyaltyOrderStatOutput[];
	}

	@Mutation(() => LoyaltyOutput)
	async createLoyalty(@Args('input') input: LoyaltyCreateInput): Promise<LoyaltyOutput> {
		// Преобразуем GraphQL Input в тип для сервиса
		const createData = {
			companyId: input.companyId,
			enabled: input.enabled,
			brandRates: input.brandRates?.map(br => ({
				id: br.id,
				brandId: br.brandId,
				rate: br.rate,
			})),
		};

		const entity = await this.loyaltyService.create(createData);
		return this.loyaltyOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => LoyaltyOutput)
	async updateLoyalty(@Args('input') input: LoyaltyUpdateInput): Promise<LoyaltyOutput> {
		// Преобразуем GraphQL Input в тип для сервиса
		const updateData = {
			id: input.id,
			companyId: input.companyId,
			enabled: input.enabled,
			brandRates: input.brandRates?.map(br => ({
				id: br.id,
				brandId: br.brandId,
				rate: br.rate,
			})),
		};

		const entity = await this.loyaltyService.update(updateData.id, updateData);
		return this.loyaltyOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => Boolean)
	async deleteLoyalty(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.loyaltyService.delete(id);
	}

	@Mutation(() => LoyaltyProductOutput, {
		description: 'Создание продукта лояльности (сувенира). Без работы с изображениями.',
	})
	async createLoyaltyProduct(
		@Args('input') input: LoyaltyProductCreateInput,
	): Promise<LoyaltyProductOutput> {
		const dto = {
			name: input.name,
			description: input.description,
			price: input.price,
			enabled: input.enabled,
			selfmade: input.selfmade,
			basketProgram: input.basketProgram,
			basketProgramMinSum: input.basketProgramMinSum,
			typeId: input.typeId,
			max: input.max,
			params: input.params?.map(p => ({ productId: p.productId, paramValue: p.paramValue ?? null })),
			fileIds: input.fileIds ?? null,
		};
		const entity = await this.loyaltyProductService.create(dto);
		const full = await this.loyaltyProductService.findOne(entity.id);
		if (!full) throw new NotFoundException(`Loyalty product ${entity.id} not found`);
		return this.loyaltyProductOutputMapper.entityToOutput(full);
	}

	@Mutation(() => LoyaltyProductOutput, {
		description: 'Обновление продукта лояльности. Без работы с изображениями.',
	})
	async updateLoyaltyProduct(
		@Args('input') input: LoyaltyProductUpdateInput,
	): Promise<LoyaltyProductOutput> {
		const dto = {
			id: input.id,
			name: input.name,
			description: input.description,
			price: input.price,
			enabled: input.enabled,
			selfmade: input.selfmade,
			basketProgram: input.basketProgram,
			basketProgramMinSum: input.basketProgramMinSum,
			typeId: input.typeId,
			max: input.max,
			params: input.params?.map(p => ({ productId: p.productId, paramValue: p.paramValue ?? null })),
			fileIds: input.fileIds ?? null,
		};
		const entity = await this.loyaltyProductService.update(input.id, dto);
		const full = await this.loyaltyProductService.findOne(entity.id);
		if (!full) throw new NotFoundException(`Loyalty product ${entity.id} not found`);
		return this.loyaltyProductOutputMapper.entityToOutput(full);
	}

	@ResolveField(() => [LoyaltyBrandRateOutput], { nullable: true })
	async brandRates(@Parent() loyalty: LoyaltyOutput): Promise<LoyaltyBrandRateOutput[]> {
		const brandRateEntities = await this.loyaltyBrandRateDataLoader
			.brandRatesByLoyalty()
			.load(loyalty.id);
		// Передаем loyaltyId из ключа, чтобы избежать запроса к БД через Reference
		return brandRateEntities.map(entity =>
			this.loyaltyBrandRateOutputMapper.entityToOutput(entity, loyalty.id),
		);
	}
}

@Resolver(() => LoyaltyProductOutput)
@UseGuards(AuthGuard)
export class LoyaltyProductOutputResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	@ResolveField(() => [FileOutput], { nullable: true })
	async files(@Parent() product: LoyaltyProductOutput): Promise<FileOutput[]> {
		if (!product.fileIds || product.fileIds.length === 0) {
			return [];
		}
		const loader = this.fkDataLoader.create<FileEntity>(FileEntity);
		const fileEntities = await Promise.all(product.fileIds.map(fileId => loader.load(fileId)));
		return fileEntities
			.filter((entity): entity is FileEntity => entity !== null)
			.map(entity => this.fileOutputMapper.entityToOutput(entity));
	}
}

/**
 * Резолвер для строки отчёта заказов лояльности.
 * company, responsible, department, loyaltyProductParam разрешаются через DataLoaders.
 */
@Resolver(() => LoyaltyOrderStatOutput)
@UseGuards(AuthGuard)
export class LoyaltyOrderStatResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly loyaltyProductParamOrderStatLoader: LoyaltyProductParamOrderStatLoader,
	) {}

	@ResolveField(() => CompanyOutput, { nullable: true })
	async company(@Parent() row: LoyaltyOrderStatOutput): Promise<CompanyOutput | null> {
		if (row.companyId == null) return null;
		const entity = await this.fkDataLoader.create(CompanyEntity).load(row.companyId);
		return entity ? this.companyOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async responsible(@Parent() row: LoyaltyOrderStatOutput): Promise<UserOutput | null> {
		if (row.responsibleId == null) return null;
		const entity = await this.fkDataLoader.create(UserEntity).load(row.responsibleId);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() row: LoyaltyOrderStatOutput): Promise<DepartmentOutput | null> {
		if (row.departmentId == null) return null;
		const entity = await this.fkDataLoader.create(DepartmentEntity).load(row.departmentId);
		return entity ? this.departmentOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => LoyaltyProductParamDto, { nullable: true })
	async loyaltyProductParam(
		@Parent() row: LoyaltyOrderStatOutput,
	): Promise<LoyaltyProductParamDto | null> {
		const item = await this.loyaltyProductParamOrderStatLoader
			.getLoad()
			.load(row.loyaltyProductParamId);
		if (!item) return null;
		return { id: item.id, name: item.name, param: item.param ?? undefined };
	}
}
