import { Resolver, Query, Args, ResolveField, Parent } from '@nestjs/graphql';
import {
	RealizationService,
	UserEntity,
	DepartmentEntity,
	SectionEntity,
	BrandEntity,
	ClientEntity,
} from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { RealizationSummaryFilterInput } from './model/realization-summary-filter.input';
import { SaleSummary } from './model/realization-filter.output';
import { RealizationOutput } from './model/realization.output';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { DepartmentOutput } from '../department/department.output';
import { SectionOutputMapper } from '../section/section-output.mapper';
import { SectionOutput } from '../section/section-output';
import { BrandOutputMapper } from '../brand/brand-output.mapper';
import { BrandOutput } from '../brand/brand.output';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { ClientOutput } from '../client/model/client.output';

@Resolver(() => SaleSummary)
@UseGuards(AuthGuard)
export class RealizationResolver {
	constructor(
		private readonly realService: RealizationService,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly sectionOutputMapper: SectionOutputMapper,
		private readonly brandOutputMapper: BrandOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
	) {}

	@Query(() => [SaleSummary])
	async summary(@Args('filter') filter: RealizationSummaryFilterInput): Promise<SaleSummary[]> {
		const { user, client, ...rest } = filter;
		return this.realService.summary({ ...rest, userFilter: user, clientFilter: client });
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async author(@Parent() saleSummary: SaleSummary): Promise<UserOutput | null> {
		if (!saleSummary.authorId) {
			return null;
		}

		const userLoader = this.fkDataLoader.create(UserEntity);
		const user = await userLoader.load(saleSummary.authorId);

		return user ? this.userOutputMapper.entityToOutput(user) : null;
	}

	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() saleSummary: SaleSummary): Promise<DepartmentOutput | null> {
		if (!saleSummary.departmentId) {
			return null;
		}

		const departmentLoader = this.fkDataLoader.create(DepartmentEntity);
		const department = await departmentLoader.load(saleSummary.departmentId);

		return department ? this.departmentOutputMapper.entityToOutput(department) : null;
	}

	@ResolveField(() => SectionOutput, { nullable: true })
	async section(@Parent() saleSummary: SaleSummary): Promise<SectionOutput | null> {
		if (!saleSummary.sectionId) {
			return null;
		}

		const sectionLoader = this.fkDataLoader.create(SectionEntity);
		const section = await sectionLoader.load(saleSummary.sectionId);

		return section ? this.sectionOutputMapper.entityToOutput(section) : null;
	}

	@ResolveField(() => BrandOutput, { nullable: true })
	async brand(@Parent() saleSummary: SaleSummary): Promise<BrandOutput | null> {
		const brandId = saleSummary.brandId;
		if (brandId == null) {
			return null;
		}

		const brandLoader = this.fkDataLoader.create(BrandEntity);
		const brand = await brandLoader.load(Number(brandId));

		return brand ? this.brandOutputMapper.entityToOutput(brand) : null;
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async client(@Parent() saleSummary: SaleSummary): Promise<ClientOutput | null> {
		if (!saleSummary.clientId) {
			return null;
		}

		const clientLoader = this.fkDataLoader.create(ClientEntity);
		const client = await clientLoader.load(saleSummary.clientId);

		return client ? this.clientOutputMapper.entityToOutput(client) : null;
	}
}

/**
 * Realization Output Resolver
 *
 * @description Резолвер для RealizationOutput с ResolveField методами для разрешения связей.
 */
@Resolver(() => RealizationOutput)
@UseGuards(AuthGuard)
export class RealizationOutputResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
	) {}

	/**
	 * Разрешение связи с автором реализации
	 *
	 * @description ResolveField для получения автора реализации. Parent всегда имеет тип основной модели Output (RealizationOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (UserOutput).
	 *
	 * @param realization - Parent объект типа RealizationOutput (основная модель)
	 * @returns Promise<UserOutput | null> - Связанный Output тип пользователя или null
	 */
	@ResolveField(() => UserOutput, { nullable: true })
	async author(@Parent() realization: RealizationOutput): Promise<UserOutput | null> {
		if (!realization.authorId) {
			return null;
		}

		const userLoader = this.fkDataLoader.create(UserEntity);
		const user = await userLoader.load(realization.authorId);

		return user ? this.userOutputMapper.entityToOutput(user) : null;
	}
}
