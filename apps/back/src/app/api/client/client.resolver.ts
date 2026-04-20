import { Query, Resolver, Args, Int, ResolveField, Parent, Mutation } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import {
	ClientRepository,
	UserEntity,
	DepartmentEntity,
	CompanyEntity,
	ClientService,
	TypeServiceEntity,
	ClientContractorEntity,
	ClientAddressEntity,
	ClientContactEntity,
	RealizationService,
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { EntityManager } from '@mikro-orm/postgresql';
import { ClientOutput } from './model/client.output';
import { OrderOutput } from '../order/model/order.output';
import { OrderOutputMapper } from '../order/mappers/order-output.mapper';
import { OrderByClientDataLoader } from '../order/loaders/order-by-client.loader';
import { ClientFilterInput } from './model/client-filter.input';
import { AccountFilterInputClientCtx } from '../accounts/model/account-filter.input';
import { CompanyOutput } from '../company/model/company.output';
import { AccountOutput } from '../accounts/account.output';
import { ContractorOutput } from '../contractor/model/contractor.output';
import { UserOutput } from '../users/model/user.output';
import { AccountDataLoader } from '../accounts/loaders/account.loader';
import { ClientLastActiveDataLoader } from './loaders/client-last-active.loader';
import { ContractorDataLoader } from '../contractor/loaders/contractor.loader';
import { FKDataLoader } from '../loaders/universal.loader';
import { CompanyOutputMapper } from '../company/mappers/company-output.mapper';
import { AccountOutputMapper } from '../accounts/mappers/account-output.mapper';
import { ContractorOutputMapper } from '../contractor/mappers/contractor-output.mapper';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { ClientOutputMapper } from './mappers/client-output.mapper';
import { CallOutput } from '../call/model/call.output';
import { CallOutputMapper } from '../call/mappers/call-output.mapper';
import { CallDataLoader } from '../call/loaders/call.loader';
import { CallFilterInputClientCtx } from '../call/model/call-filter.input';
import { UseGuards, Logger } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { DepartmentOutput } from '../department/department.output';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { ClientStatDataLoader } from './loaders/client-stat.loader';
import { ClientStatFilterInput } from './model/client-stat-filter.input';
import { ClientStatDayOutput } from './model/client-stat-day.output';
import { ClientStatDayOutputMapper } from './mappers/client-stat-day-output.mapper';
import { ClientAccountFirstDateDataLoader } from './loaders/client-account-first-date.loader';
import { ClientCallFirstDateDataLoader } from './loaders/client-call-first-date.loader';
import { ClientCallLastDateDataLoader } from './loaders/client-call-last-date.loader';
import { ClientCallSuccessLastDateDataLoader } from './loaders/client-call-success-last-date.loader';
import { ClientInfoDataLoader } from './loaders/client-info.loader';
import { ClientCompanyHasRealizationDataLoader } from './loaders/client-company-has-realization.loader';
import { ClientMeetingLastDateDataLoader } from './loaders/client-meeting-last-date.loader';
import { ClientHasAccountEnabledDataLoader } from './loaders/client-has-account-enabled.loader';
import { ClientHasAccountEnabledApiDataLoader } from './loaders/client-has-account-enabled-api.loader';
import { ClientTypeServiceDataLoader } from './loaders/client-type-service.loader';
import { TypeServiceOutput } from './model/type-service.output';
import { TypeServiceOutputMapper } from './mappers/type-service-output.mapper';
import { HitFilterInputClientCtx } from '../hit/model/hit-filter.input';
import { HitSumDataLoader } from '../hit/loaders/hit-sum.loader';
import { AddressOutput } from '../address/model/address.output';
import { AddressDataLoader } from '../address/loaders/address.loader';
import { AddressOutputMapper } from '../address/mappers/address-output.mapper';
import { ContactOutput } from '../contact/model/contact.output';
import { ContactDataLoader } from '../contact/loaders/contact.loader';
import { ContactOutputMapper } from '../contact/mappers/contact-output.mapper';
import { ClientPatchInput } from './model/client-patch.input';
import { SaleSummary } from '../realization/model/realization-filter.output';
import { RealizationSummaryFilterInputClientCtx } from '../realization/model/realization-summary-filter.input';
import { RealizationSummaryByClientDataLoader } from '../realization/loaders/realization-summary-by-client.loader';
import { ClientLoyaltySummaryFilterInput } from './model/client-loyalty-summary-filter.input';
import { ClientLoyaltySummaryOutput } from './model/client-loyalty-summary.output';
import { ClientLoyaltySummaryByClientDataLoader } from './loaders/client-loyalty-summary.loader';
import { ClientOzonSummaryFilterInput } from './model/client-ozon-summary-filter.input';
import { ClientOzonSummaryOutput } from './model/client-ozon-summary.output';
import { ClientOzonSummaryByClientDataLoader } from './loaders/client-ozon-summary.loader';
import { RealizationByClientDataLoader } from '../realization/loaders/realization-by-client.loader';
import { RealizationOutput } from '../realization/model/realization.output';
import { RealizationOutputMapper } from '../realization/mappers/realization-output.mapper';
import { RealizationFilterInputClientCtx } from '../realization/model/realization-filter.input';
import { ClientCallDurationLast30DaysDataLoader } from './loaders/client-call-duration-last-30-days.loader';
import { ClientMonthsWithoutPurchaseDataLoader } from './loaders/client-months-without-purchase.loader';
import { ClientSalesDynamicsDataLoader } from './loaders/client-sales-dynamics.loader';
import { ClientResponsibleAssignedDateDataLoader } from './loaders/client-responsible-assigned-date.loader';
import { ClientPurchaseFrequencyDataLoader } from './loaders/client-purchase-frequency.loader';
import { ClientHitManagerPercentDataLoader } from './loaders/client-hit-manager-percent.loader';
import { MoveContractorToClientOutput } from './model/move-contractor.output';
import { MoveAccountToClientOutput } from './model/move-account.output';
import { MoveAddressToClientOutput } from './model/move-address.output';
import { MoveContactToClientOutput } from './model/move-contact.output';

/**
 * Client Resolver - Резолвер для работы с клиентами
 *
 * @description GraphQL резолвер для управления клиентами. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - ResolveField всегда возвращает тип связанного Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => ClientOutput)
@UseGuards(AuthGuard)
export class ClientResolver {
	private readonly logger = new Logger(ClientResolver.name);

	constructor(
		private readonly em: EntityManager,
		private readonly clientRepository: ClientRepository,
		private readonly clientService: ClientService,
		private readonly realizationService: RealizationService,
		private readonly accountDataLoader: AccountDataLoader,
		private readonly clientLastActiveDataLoader: ClientLastActiveDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly fkDataLoader: FKDataLoader,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
		private readonly clientStatDataLoader: ClientStatDataLoader,
		private readonly clientStatDayOutputMapper: ClientStatDayOutputMapper,
		private readonly clientAccountFirstDateDataLoader: ClientAccountFirstDateDataLoader,
		private readonly clientCallFirstDateDataLoader: ClientCallFirstDateDataLoader,
		private readonly clientCallLastDateDataLoader: ClientCallLastDateDataLoader,
		private readonly clientCallSuccessLastDateDataLoader: ClientCallSuccessLastDateDataLoader,
		private readonly clientInfoDataLoader: ClientInfoDataLoader,
		private readonly clientCompanyHasRealizationDataLoader: ClientCompanyHasRealizationDataLoader,
		private readonly clientHasAccountEnabledDataLoader: ClientHasAccountEnabledDataLoader,
		private readonly clientHasAccountEnabledApiDataLoader: ClientHasAccountEnabledApiDataLoader,
		private readonly clientTypeServiceDataLoader: ClientTypeServiceDataLoader,
		private readonly typeServiceOutputMapper: TypeServiceOutputMapper,
		private readonly clientMeetingLastDateDataLoader: ClientMeetingLastDateDataLoader,
		private readonly callDataLoader: CallDataLoader,
		private readonly callOutputMapper: CallOutputMapper,
		private readonly orderByClientLoader: OrderByClientDataLoader,
		private readonly orderOutputMapper: OrderOutputMapper,
		private readonly hitSumDataLoader: HitSumDataLoader,
		private readonly addressDataLoader: AddressDataLoader,
		private readonly addressOutputMapper: AddressOutputMapper,
		private readonly contactDataLoader: ContactDataLoader,
		private readonly contactOutputMapper: ContactOutputMapper,
		private readonly realizationSummaryByClientDataLoader: RealizationSummaryByClientDataLoader,
		private readonly realizationByClientDataLoader: RealizationByClientDataLoader,
		private readonly realizationOutputMapper: RealizationOutputMapper,
		private readonly clientCallDurationLast30DaysDataLoader: ClientCallDurationLast30DaysDataLoader,
		private readonly clientMonthsWithoutPurchaseDataLoader: ClientMonthsWithoutPurchaseDataLoader,
		private readonly clientSalesDynamicsDataLoader: ClientSalesDynamicsDataLoader,
		private readonly clientResponsibleAssignedDateDataLoader: ClientResponsibleAssignedDateDataLoader,
		private readonly clientPurchaseFrequencyDataLoader: ClientPurchaseFrequencyDataLoader,
		private readonly clientHitManagerPercentDataLoader: ClientHitManagerPercentDataLoader,
		private readonly clientLoyaltySummaryByClientDataLoader: ClientLoyaltySummaryByClientDataLoader,
		private readonly clientOzonSummaryByClientDataLoader: ClientOzonSummaryByClientDataLoader,
	) {}

	/**
	 * Получение списка клиентов с фильтрацией
	 *
	 * @description Query для получения массива клиентов. Output модель содержит только простые данные без связей.
	 * Связи (company, department, responsible, accounts, contractors) разрешаются через ResolveField методы.
	 * Использует ClientRepository.filter() напрямую для получения Entity.
	 *
	 * @param filter - Опциональный фильтр типа ClientFilterInput с валидаторами
	 * @param includeSummaryFilters - Клиент должен быть в каждом из summary (AND = пересечение).
	 * @param excludeSummaryFilters - Клиент не должен быть ни в одном из этих summary (вычитание множеств).
	 * @returns Promise<ClientOutput[]> - Массив Output моделей клиентов
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients(
	 *     includeSummaryFilters: [
	 *       { periodType: PREV_MONTH, maxSum: 10000 }
	 *       { periodType: THIS_MONTH, minSum: 100000 }
	 *     ]
	 *     excludeSummaryFilters: [{ period: ["2024-01-01", "2024-12-31"] }]
	 *   ) {
	 *     id
	 *     company { name }
	 *     createdAt
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [ClientOutput], {
		name: 'clients',
		description: 'Получение списка клиентов с фильтрацией',
	})
	async clients(
		@Args('filter', { type: () => ClientFilterInput, nullable: true })
		filter?: ClientFilterInput,
		@Args('includeSummaryFilters', {
			type: () => [RealizationSummaryFilterInputClientCtx],
			nullable: true,
			description: 'Клиент должен быть в каждом из summary (AND).',
		})
		includeSummaryFilters?: RealizationSummaryFilterInputClientCtx[],
		@Args('excludeSummaryFilters', {
			type: () => [RealizationSummaryFilterInputClientCtx],
			nullable: true,
			description: 'Клиент не должен быть ни в одном из этих summary.',
		})
		excludeSummaryFilters?: RealizationSummaryFilterInputClientCtx[],
	): Promise<ClientOutput[]> {
		let effectiveFilter: ClientFilterInput = filter ?? {};

		// INCLUDE: пересечение множеств (AND)
		if (includeSummaryFilters != null && includeSummaryFilters.length > 0) {
			let candidateIds: number[] | null = null;

			for (let i = 0; i < includeSummaryFilters.length; i++) {
				const f = includeSummaryFilters[i];
				const { user, ...rest } = f;
				const groupBy = f.groupBy?.length > 0 ? f.groupBy : [GroupBy.CLIENT];
				const summaryArg = { ...rest, groupBy, userFilter: user };
				this.logger.debug(
					`clients includeSummaryFilters[${i}] summary arg: ${JSON.stringify(summaryArg)}`,
				);
				const summaries = await this.realizationService.summary(summaryArg);
				const ids = [
					...new Set(
						summaries.map(s => s.clientId).filter((id): id is number => id != null),
					),
				];
				this.logger.debug(
					`clients includeSummaryFilters[${i}] summaries count=${summaries.length}, clientIds count=${ids.length}, sample ids=[${ids.slice(0, 5).join(', ')}]`,
				);
				if (ids.length === 0) {
					candidateIds = [];
					break;
				}
				if (candidateIds === null) {
					candidateIds = ids;
				} else {
					const set = new Set(ids);
					candidateIds = candidateIds.filter(id => set.has(id));
					if (candidateIds.length === 0) break;
				}
			}

			if (candidateIds === null || candidateIds.length === 0) {
				this.logger.debug(
					'clients includeSummaryFilters: candidateIds empty, returning []',
				);
				return [];
			}
			this.logger.debug(
				`clients includeSummaryFilters: candidateIds count=${candidateIds.length}, sample=[${candidateIds.slice(0, 5).join(', ')}]`,
			);
			const existingIds = effectiveFilter.ids;
			effectiveFilter = {
				...effectiveFilter,
				ids:
					existingIds?.length > 0
						? existingIds.filter(id => (candidateIds ?? []).includes(id))
						: candidateIds,
			};
		}

		// EXCLUDE: вычитаем клиентов, попавших в эти summary
		if (excludeSummaryFilters != null && excludeSummaryFilters.length > 0) {
			const excludeSet = new Set<number>();

			for (let i = 0; i < excludeSummaryFilters.length; i++) {
				const f = excludeSummaryFilters[i];
				if (f == null) continue;
				const { user, ...rest } = f;
				const groupBy = f.groupBy?.length > 0 ? f.groupBy : [GroupBy.CLIENT];
				const summaryArg = { ...rest, groupBy, userFilter: user };
				this.logger.debug(
					`clients excludeSummaryFilters[${i}] summary arg: ${JSON.stringify(summaryArg)}`,
				);
				const summaries = await this.realizationService.summary(summaryArg);
				for (const s of summaries) {
					if (s.clientId != null) excludeSet.add(s.clientId);
				}
				this.logger.debug(
					`clients excludeSummaryFilters[${i}] summaries count=${summaries.length}, excludeSet size after=${excludeSet.size}`,
				);
			}

			const existingIds = effectiveFilter.ids;
			this.logger.debug(
				`clients excludeSummaryFilters: existingIds length=${existingIds?.length ?? 0}, excludeSet size=${excludeSet.size}, sample excludeIds=[${[...excludeSet].slice(0, 10).join(', ')}]`,
			);

			if (existingIds != null && existingIds.length > 0) {
				const before = existingIds.length;
				effectiveFilter = {
					...effectiveFilter,
					ids: existingIds.filter(id => !excludeSet.has(id)),
				};
				this.logger.debug(
					`clients excludeSummaryFilters: after subtract ids length ${before} -> ${effectiveFilter.ids?.length ?? 0}`,
				);
			} else if (existingIds === undefined && excludeSet.size > 0) {
				// Базового множества не было (не было include и filter.ids) — получаем всех клиентов и вычитаем exclude
				const allEntities = await this.clientRepository.filter({});
				const allIds = allEntities.map(e => e.id);
				effectiveFilter = {
					...effectiveFilter,
					ids: allIds.filter(id => !excludeSet.has(id)),
				};
				this.logger.debug(
					`clients excludeSummaryFilters: no base ids, loaded all ${allIds.length}, after subtract=${effectiveFilter.ids?.length ?? 0}`,
				);
			}
			// иначе existingIds === [] (пустое множество после include) — ничего не делаем, результат остаётся пустым
		}

		// Пустой ids: [] репозиторий не фильтрует (ids?.length = 0), вернул бы всех — возвращаем [] явно
		if (effectiveFilter.ids?.length === 0) {
			return [];
		}

		const entities = await this.clientRepository.filter(effectiveFilter);
		return entities.map(entity => this.clientOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение одного клиента по ID
	 *
	 * @description Query для получения одного клиента по идентификатору.
	 * Использует метод clients() с фильтром по ID.
	 *
	 * @param id - Идентификатор клиента
	 * @returns Promise<ClientOutput | null> - Output модель клиента или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   client(id: 1) {
	 *     id
	 *     potential
	 *     companyId
	 *     departmentId
	 *     responsibleId
	 *   }
	 * }
	 * ```
	 */
	@Query(() => ClientOutput, { nullable: true })
	async client(@Args('id', { type: () => Int }) id: number): Promise<ClientOutput | null> {
		return (await this.clients({ ids: [id] }))[0];
	}

	/**
	 * Получение списка всех типов сервисов
	 *
	 * @description Query для получения всех типов сервисов из таблицы company_type_service
	 *
	 * @returns Promise<TypeServiceOutput[]> - Массив Output моделей типов сервисов
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   typeServices {
	 *     id
	 *     name
	 *     description
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [TypeServiceOutput], {
		name: 'typeServices',
		description: 'Получение списка всех типов сервисов',
	})
	async typeServices(): Promise<TypeServiceOutput[]> {
		const entities = await this.em.find(TypeServiceEntity, {}, { orderBy: { id: 'asc' } });
		return entities.map(entity => this.typeServiceOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с компанией клиента
	 *
	 * @description ResolveField для получения связанной компании. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (CompanyOutput).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<CompanyOutput | null> - Связанный Output тип компании или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     company {
	 *       id
	 *       name
	 *       code1c
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => CompanyOutput, { nullable: true })
	async company(@Parent() client: ClientOutput): Promise<CompanyOutput | null> {
		const companyId = client.companyId;
		if (!companyId) {
			return null;
		}
		const companyEntity = await this.fkDataLoader.create(CompanyEntity).load(companyId);
		return companyEntity ? this.companyOutputMapper.entityToOutput(companyEntity) : null;
	}

	/**
	 * Разрешение связи с отделом (филиалом) клиента
	 *
	 * @description ResolveField для получения связанного отдела/филиала. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (DepartmentOutput).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<DepartmentOutput | null> - Связанный Output тип отдела или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     department {
	 *       id
	 *       title
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() client: ClientOutput): Promise<DepartmentOutput | null> {
		const departmentId = client.departmentId;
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

	/**
	 * Разрешение связи с ответственным менеджером клиента
	 *
	 * @description ResolveField для получения связанного ответственного пользователя. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (UserOutput).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<UserOutput | null> - Связанный Output тип пользователя или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     responsible {
	 *       id
	 *       name
	 *       email
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => UserOutput, { nullable: true })
	async responsible(@Parent() client: ClientOutput): Promise<UserOutput | null> {
		const responsibleId = client.responsibleId;
		if (!responsibleId) {
			return null;
		}
		const userEntity = await this.fkDataLoader.create(UserEntity).load(responsibleId);
		return userEntity ? this.userOutputMapper.entityToOutput(userEntity) : null;
	}

	/**
	 * Разрешение связи с аккаунтами клиента
	 *
	 * @description ResolveField для получения связанных аккаунтов клиента. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (AccountOutput[]).
	 * Поддерживает фильтрацию аккаунтов через AccountFilterInputClientCtx (без поля clientIds).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @param filter - Опциональный фильтр типа AccountFilterInputClientCtx для фильтрации аккаунтов
	 * @returns Promise<AccountOutput[]> - Массив связанных Output типов аккаунтов
	 * ids?: number[];
	 *  companyIds?: number[];
	 *  clientIds?: number[];
	 *  active?: boolean;
	 *  email?: string;
	 * @example
	 * ```graphql
	 * query {
	 *   clients(filter:{}) {
	 *     id
	 *     accounts(filter: { active: true, clientIds:[1] }) {
	 *       id
	 *       email
	 *       active
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [AccountOutput], { nullable: true })
	async accounts(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => AccountFilterInputClientCtx, nullable: true })
		filter?: AccountFilterInputClientCtx,
	): Promise<AccountOutput[]> {
		// Используем составной ключ с фильтром
		const accountEntities = await this.accountDataLoader
			.accountsByClient()
			.load({ clientId: client.id, filter });

		return accountEntities.map(entity => this.accountOutputMapper.entityToOutput(entity));
	}

	/**
	 * Последняя активность по портфелю аккаунтов клиента: max(hit) одним батч-SQL по client id (без обхода аккаунтов в резолвере).
	 */
	@ResolveField(() => Date, { nullable: true })
	async lastActive(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientLastActiveDataLoader.lastActiveAt().load(client.id);
	}

	/**
	 * Разрешение связи со звонками клиента
	 *
	 * @description ResolveField для получения связанных звонков клиента. Использует специализированный
	 * DataLoader с контекстным фильтром без поля clientIds.
	 * Поддерживает фильтрацию по period (массив [from, to]) и durationMin (минимальная длительность в секундах).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @param filter - Опциональный фильтр типа CallFilterInputClientCtx для фильтрации звонков
	 * @returns Promise<CallOutput[]> - Массив связанных Output типов звонков
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     calls(filter: { period: ["2024-01-01", "2024-12-31"], durationMin: 10 }) {
	 *       id
	 *       dateCreate
	 *       duration
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [CallOutput], { nullable: true })
	async calls(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => CallFilterInputClientCtx, nullable: true })
		filter?: CallFilterInputClientCtx,
	): Promise<CallOutput[]> {
		const callEntities = await this.callDataLoader
			.callsByClient()
			.load({ clientId: client.id, filter });

		return callEntities.map(entity => this.callOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с контрагентами клиента
	 *
	 * @description ResolveField для получения связанных контрагентов клиента. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (ContractorOutput[]).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<ContractorOutput[]> - Массив связанных Output типов контрагентов
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     contractors {
	 *       id
	 *       inn
	 *       title
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [ContractorOutput], { nullable: true })
	async contractors(@Parent() client: ClientOutput): Promise<ContractorOutput[]> {
		const contractorEntities = await this.contractorDataLoader
			.contractorsByClient()
			.load(client.id);
		return contractorEntities.map(entity => this.contractorOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => ClientStatDayOutput, { nullable: true, name: 'clientStatDay' })
	async clientStatDay(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => ClientStatFilterInput }) filter: ClientStatFilterInput,
	): Promise<ClientStatDayOutput | null> {
		const row = await this.clientStatDataLoader
			.aggregate()
			.load({ clientId: client.id, filter });
		if (!row) return null;
		return this.clientStatDayOutputMapper.entityToOutput(client.id, row);
	}

	// /**
	//  * Создание нового клиента
	//  *
	//  * @description Mutation для создания клиента. Input имеет валидаторы и соответствующий тип в lib/service.
	//  * Функция типизирована и возвращает Output модель с простыми данными.
	//  *
	//  * @param input - Input модель ClientCreateInput с валидаторами
	//  * @returns Promise<ClientOutput> - Output модель созданного клиента
	//  *
	//  * @example
	//  * ```graphql
	//  * mutation {
	//  *   createClient(input: {
	//  *     companyId: 1
	//  *     departmentId: 1
	//  *     responsibleId: 1
	//  *     potential: 10000
	//  *   }) {
	//  *     id
	//  *     companyId
	//  *     departmentId
	//  *     responsibleId
	//  *     potential
	//  *   }
	//  * }
	//  * ```
	//  */
	// @Mutation(() => ClientOutput)
	// @UseGuards(AuthGuard)
	// async createClient(@Args('input') input: ClientCreateInput): Promise<ClientOutput> {
	// 	const entity = await this.clientService.create(input);
	// 	return this.clientOutputMapper.entityToOutput(entity);
	// }

	// /**
	//  * Обновление существующего клиента
	//  *
	//  * @description Mutation для обновления клиента. Input имеет валидаторы и соответствующий тип в lib/service.
	//  * Функция типизирована и возвращает Output модель с простыми данными.
	//  *
	//  * @param input - Input модель ClientUpdateInput с валидаторами (содержит id для обновления)
	//  * @returns Promise<ClientOutput> - Output модель обновленного клиента
	//  *
	//  * @example
	//  * ```graphql
	//  * mutation {
	//  *   updateClient(input: {
	//  *     id: 1
	//  *     potential: 15000
	//  *   }) {
	//  *     id
	//  *     potential
	//  *   }
	//  * }
	//  * ```
	//  */
	// @Mutation(() => ClientOutput)
	// @UseGuards(AuthGuard)
	// async updateClient(@Args('input') input: ClientUpdateInput): Promise<ClientOutput> {
	// 	const entity = await this.clientService.update(input.id, input);
	// 	return this.clientOutputMapper.entityToOutput(entity);
	// }

	// /**
	//  * Удаление клиента
	//  *
	//  * @description Mutation для удаления клиента по ID. Параметр типизирован как ClientID.
	//  * Функция типизирована и возвращает boolean результат операции.
	//  *
	//  * @param id - Идентификатор клиента (типизированный как ClientID)
	//  * @returns Promise<boolean> - Результат операции удаления
	//  *
	//  * @example
	//  * ```graphql
	//  * mutation {
	//  *   deleteClient(id: 1)
	//  * }
	//  * ```
	//  */
	// @Mutation(() => Boolean)
	// @UseGuards(AuthGuard)
	// async deleteClient(@Args('id', { type: () => Int }) id: ClientID): Promise<boolean> {
	// 	return this.clientService.delete(id);
	// }

	/**
	 * Разрешение поля accountFirstDateCreate - дата создания самого раннего аккаунта клиента
	 *
	 * @description ResolveField для получения даты создания самого раннего аккаунта клиента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<Date | null> - Дата создания самого раннего аккаунта или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     accountFirstDateCreate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	async accountFirstDateCreate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientAccountFirstDateDataLoader.accountFirstDateCreate().load(client.id);
	}

	/**
	 * Разрешение поля firstAccountSourceId — source_id из первой по dateCreate регистрации (аккаунта), где source_id заполнен
	 */
	@ResolveField(() => Int, { nullable: true })
	async firstAccountSourceId(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientAccountFirstDateDataLoader.firstAccountSourceId().load(client.id);
	}

	/**
	 * Разрешение поля isHasAccountEnabled - проверка наличия активных аккаунтов у клиента
	 *
	 * @description ResolveField для проверки наличия хотя бы одного активного аккаунта у клиента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<boolean> - true если есть активные аккаунты, false если нет
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     isHasAccountEnabled
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Boolean)
	async isHasAccountEnabled(@Parent() client: ClientOutput): Promise<boolean> {
		return this.clientHasAccountEnabledDataLoader.hasAccountEnabled().load(client.id);
	}

	/**
	 * Разрешение поля meetingLastDateCreate - дата создания последней встречи клиента
	 */
	@ResolveField(() => Date, { nullable: true })
	async meetingLastDateCreate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientMeetingLastDateDataLoader.meetingLastDateCreate().load(client.id);
	}

	/**
	 * Разрешение поля callFirstDate - дата создания самого раннего звонка клиента
	 *
	 * @description ResolveField для получения даты создания самого раннего звонка клиента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<Date | null> - Дата создания самого раннего звонка или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     callFirstDate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	async callFirstDate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientCallFirstDateDataLoader.callFirstDateCreate().load(client.id);
	}

	/**
	 * Разрешение поля callLastDate - дата последнего звонка клиента (duration > 10 секунд)
	 *
	 * @description ResolveField для получения даты последнего звонка клиента с длительностью более 10 секунд.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<Date | null> - Дата последнего звонка с duration > 10 секунд или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     callLastDate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	async callLastDate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientCallLastDateDataLoader.callLastDate().load(client.id);
	}

	/**
	 * Разрешение поля callSuccessLastDate - дата последнего успешного звонка клиента (duration > 10 секунд, statusCode = 200)
	 *
	 * @description ResolveField для получения даты последнего успешного звонка клиента с длительностью более 10 секунд.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<Date | null> - Дата последнего успешного звонка с duration > 10 секунд и statusCode = 200 или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     callSuccessLastDate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	async callSuccessLastDate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientCallSuccessLastDateDataLoader.callSuccessLastDate().load(client.id);
	}

	/**
	 * Разрешение поля infoFillPercent - процент заполнения информации о клиенте
	 *
	 * @description ResolveField для получения процента заполнения информации о клиенте.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<number | null> - Процент заполнения информации (0-100) или null если информации нет
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     infoFillPercent
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Number, { nullable: true })
	async infoFillPercent(@Parent() client: ClientOutput): Promise<number | null> {
		const clientInfo = await this.clientInfoDataLoader.infoByClient().load(client.id);
		return clientInfo?.percent ?? null;
	}

	/**
	 * Разрешение поля companyHasRealization - наличие продаж у компании клиента
	 *
	 * @description ResolveField для проверки наличия продаж (Realization) у контрагентов всех клиентов компании.
	 * Проверяет наличие продаж у ВСЕХ контрагентов компании, а не только у контрагентов конкретного клиента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<boolean> - true если есть хотя бы одна Realization у контрагентов компании, false если нет
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     companyHasRealization
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Boolean)
	async companyHasRealization(@Parent() client: ClientOutput): Promise<boolean> {
		return this.clientCompanyHasRealizationDataLoader.companyHasRealization().load(client.id);
	}

	/**
	 * Разрешение поля pontentialLabel - метка потенциала клиента на основе значения potential
	 *
	 * @description ResolveField для расчета метки потенциала клиента на основе значения potential.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Логика расчета:
	 * - C [<300 т.р.] - если potential < 300000
	 * - B [>=300 т.р.] - если potential >= 300000 и < 500000
	 * - A [>=500 т.р.] - если potential >= 500000
	 * - пустая строка - если potential не определен
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<string | null> - Метка потенциала или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     potential
	 *     pontentialLabel
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => String, { nullable: true })
	async pontentialLabel(@Parent() client: ClientOutput): Promise<string | null> {
		const potential = client.potential;

		if (potential === null || potential === undefined) {
			return null;
		}

		if (potential < 300000) {
			return 'C [<300 т.р.]';
		} else if (potential >= 300000 && potential < 500000) {
			return 'B [>=300 т.р.]';
		} else if (potential >= 500000) {
			return 'A [>=500 т.р.]';
		}

		return null;
	}

	/**
	 * Разрешение связи с заказами клиента
	 * Загрузка заказов по companyId клиента через DataLoader с батчингом.
	 */
	@ResolveField(() => [OrderOutput], { nullable: true })
	async orders(@Parent() client: ClientOutput): Promise<OrderOutput[]> {
		const entities = await this.orderByClientLoader.byClient().load(client.id);
		return (entities ?? []).map(e => this.orderOutputMapper.entityToOutput(e));
	}

	/**
	 * Разрешение поля hitsSum - подсчет количества hits клиента по фильтру
	 *
	 * @description ResolveField для подсчета количества hits клиента с учетом фильтра.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @param filter - Опциональный фильтр типа HitFilterInputClientCtx для фильтрации hits
	 * @returns Promise<number> - Количество hits для клиента
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     hitsSum(filter: { period: ["2024-01-01", "2024-12-31"] })
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Number)
	async hitsSum(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => HitFilterInputClientCtx, nullable: true })
		filter?: HitFilterInputClientCtx,
	): Promise<number> {
		return this.hitSumDataLoader.sumByClient().load({ clientId: client.id, filter });
	}

	/**
	 * Разрешение поля typeService - типы сервисов клиента
	 */
	@ResolveField(() => [TypeServiceOutput], { nullable: true })
	async typeService(@Parent() client: ClientOutput): Promise<TypeServiceOutput[]> {
		const typeServiceEntities = await this.clientTypeServiceDataLoader
			.typeServicesByClient()
			.load(client.id);
		return typeServiceEntities.map(entity =>
			this.typeServiceOutputMapper.entityToOutput(entity),
		);
	}

	/**
	 * Разрешение поля info - JSON информация о клиенте
	 */
	@ResolveField(() => GraphQLJSON, { nullable: true })
	async info(@Parent() client: ClientOutput): Promise<unknown | null> {
		const clientInfo = await this.clientInfoDataLoader.infoByClient().load(client.id);
		if (!clientInfo || !clientInfo.info) {
			return null;
		}
		if (typeof clientInfo.info === 'string') {
			try {
				return JSON.parse(clientInfo.info);
			} catch {
				return clientInfo.info;
			}
		}
		return clientInfo.info;
	}

	/**
	 * Разрешение поля hasAccountEnabledApi - есть ли аккаунт с включенным API
	 */
	@ResolveField(() => Boolean)
	async hasAccountEnabledApi(@Parent() client: ClientOutput): Promise<boolean> {
		return this.clientHasAccountEnabledApiDataLoader.hasAccountEnabledApi().load(client.id);
	}

	/**
	 * Разрешение поля hasAccountEnabledAccess - есть ли активный аккаунт
	 */
	@ResolveField(() => Boolean)
	async hasAccountEnabledAccess(@Parent() client: ClientOutput): Promise<boolean> {
		return this.clientHasAccountEnabledDataLoader.hasAccountEnabled().load(client.id);
	}

	/**
	 * Разрешение связи с адресами клиента
	 *
	 * @description ResolveField для получения связанных адресов клиента. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (AddressOutput[]).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<AddressOutput[]> - Массив связанных Output типов адресов
	 */
	@ResolveField(() => [AddressOutput], { nullable: true })
	async addresses(@Parent() client: ClientOutput): Promise<AddressOutput[]> {
		const addressEntities = await this.addressDataLoader.addressesByClient().load(client.id);
		return addressEntities.map(entity => this.addressOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с контактами клиента (contact_person + contact_person_phones)
	 *
	 * @description ResolveField для получения связанных контактов клиента с телефонами. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (ContactOutput[] с телефонами).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<ContactOutput[]> - Массив связанных Output типов контактов с телефонами
	 */
	@ResolveField(() => [ContactOutput], { nullable: true })
	async contacts(@Parent() client: ClientOutput): Promise<ContactOutput[]> {
		const contactEntities = await this.contactDataLoader.contactsByClient().load(client.id);
		return contactEntities.map(entity => this.contactOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с summary (реализациями) клиента
	 *
	 * @description ResolveField для получения связанных summary (реализаций) клиента. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет summary, и возвращает массив SaleSummary.
	 * Поддерживает фильтрацию summary через RealizationSummaryFilterInputClientCtx (без поля clientIds).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @param filter - Опциональный фильтр типа RealizationSummaryFilterInputClientCtx для фильтрации summary
	 * @returns Promise<SaleSummary[]> - Массив связанных SaleSummary
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     summary(filter: { period: ["2024-01-01", "2024-12-31"], groupBy: [CLIENT] }) {
	 *       sum
	 *       margin
	 *       costsum
	 *       profit
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [SaleSummary], { nullable: true })
	async summary(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => RealizationSummaryFilterInputClientCtx, nullable: true })
		filter?: RealizationSummaryFilterInputClientCtx,
	): Promise<SaleSummary[]> {
		const summaries = await this.realizationSummaryByClientDataLoader
			.summaryByClient()
			.load({ clientId: client.id, filter });

		return summaries;
	}

	/**
	 * Сводка по бонусной программе лояльности для клиента (компании).
	 * Начислено за период, списано за период, текущий остаток.
	 * Работает через DataLoader. Фильтр: период (period/periodType), loyaltyEnabled.
	 */
	@ResolveField(() => ClientLoyaltySummaryOutput, { nullable: true })
	async loyaltySummary(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => ClientLoyaltySummaryFilterInput, nullable: true })
		filter?: ClientLoyaltySummaryFilterInput,
	): Promise<ClientLoyaltySummaryOutput | null> {
		return this.clientLoyaltySummaryByClientDataLoader.loyaltySummaryByClient().load({
			clientId: client.id,
			companyId: client.companyId,
			filter,
		});
	}

	/**
	 * Сводка по бонусной программе Ozon для клиента (bonus_person_reward по контактам клиента).
	 * Работает через DataLoader. Фильтр: период (period/periodType).
	 */
	@ResolveField(() => ClientOzonSummaryOutput, { nullable: true })
	async ozonSummary(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => ClientOzonSummaryFilterInput, nullable: true })
		filter?: ClientOzonSummaryFilterInput,
	): Promise<ClientOzonSummaryOutput | null> {
		return this.clientOzonSummaryByClientDataLoader
			.ozonSummaryByClient()
			.load({ clientId: client.id, filter });
	}

	/**
	 * Разрешение связи с реализациями клиента
	 *
	 * @description ResolveField для получения связанных реализаций клиента. Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит их в связанный Output (RealizationOutput[]).
	 * Поддерживает фильтрацию реализаций через RealizationFilterInputClientCtx (без поля clientIds).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @param filter - Опциональный фильтр типа RealizationFilterInputClientCtx для фильтрации реализаций
	 * @returns Promise<RealizationOutput[]> - Массив связанных Output типов реализаций
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     realizations(filter: { period: ["2024-01-01", "2024-12-31"] }) {
	 *       id
	 *       period
	 *       debit
	 *       isPaid
	 *       docName
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [RealizationOutput], { nullable: true })
	async realizations(
		@Parent() client: ClientOutput,
		@Args('filter', { type: () => RealizationFilterInputClientCtx, nullable: true })
		filter?: RealizationFilterInputClientCtx,
	): Promise<RealizationOutput[]> {
		const realizationEntities = await this.realizationByClientDataLoader
			.realizationsByClient()
			.load({ clientId: client.id, filter });

		return realizationEntities.map(entity =>
			this.realizationOutputMapper.entityToOutput(entity),
		);
	}

	/**
	 * PATCH мутация для обновления клиента
	 *
	 * @description Мутация для частичного обновления клиента. Принимает опциональные поля.
	 * При изменении поля responsible автоматически создается запись в истории через Event Subscriber.
	 * Поддерживает обновление поля info в формате JSON.
	 *
	 * @param input - Input модель ClientPatchInput с опциональными полями для обновления
	 * @returns Promise<ClientOutput> - Output модель обновленного клиента
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   patchClient(input: {
	 *     id: 1
	 *     responsibleId: 2
	 *     potential: 50000
	 *     info: { "key": "value" }
	 *   }) {
	 *     id
	 *     responsibleId
	 *     potential
	 *   }
	 * }
	 * ```
	 */
	@Mutation(() => ClientOutput)
	async patchClient(@Args('input') input: ClientPatchInput): Promise<ClientOutput> {
		this.clientTypeServiceDataLoader.typeServicesByClient().clear(input.id);
		this.clientInfoDataLoader.infoByClient().clear(input.id);
		const entity = await this.clientService.patch(input.id, input);
		this.clientTypeServiceDataLoader.typeServicesByClient().clear(input.id);
		this.clientInfoDataLoader.infoByClient().clear(input.id);
		return this.clientOutputMapper.entityToOutput(entity);
	}

	/**
	 * Разрешение поля callDurationLast30Days - сумма длительности звонков за последние 30 дней
	 *
	 * @description ResolveField для получения суммы длительности звонков за последние 30 дней (в минутах).
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<number | null> - Сумма длительности звонков в минутах или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     callDurationLast30Days
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Int, { nullable: true })
	async callDurationLast30Days(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientCallDurationLast30DaysDataLoader.callDurationLast30Days().load(client.id);
	}

	/**
	 * Разрешение поля monthsWithoutPurchase - количество месяцев без покупок
	 *
	 * @description ResolveField для получения количества месяцев с момента последней покупки до текущего момента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<number | null> - Количество месяцев без покупок или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     monthsWithoutPurchase
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Int, { nullable: true })
	async monthsWithoutPurchase(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientMonthsWithoutPurchaseDataLoader.monthsWithoutPurchase().load(client.id);
	}

	/**
	 * Разрешение поля salesDynamics - динамика продаж (6 и 3 месяца)
	 *
	 * @description ResolveField для получения динамики продаж: процент изменения суммы продаж за последние 3 месяца относительно предыдущих 3 месяцев (6 месяцев назад).
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<number | null> - Динамика продаж в процентах или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     salesDynamics
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Number, { nullable: true })
	async salesDynamics(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientSalesDynamicsDataLoader.salesDynamics().load(client.id);
	}

	/**
	 * Разрешение поля departmentCreatedDate - дата создания подразделения
	 *
	 * @description ResolveField для получения даты создания подразделения (createdAt клиента).
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Просто возвращает createdAt клиента без дополнительных запросов к БД.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Date | null - Дата создания подразделения (createdAt клиента) или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     departmentCreatedDate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	departmentCreatedDate(@Parent() client: ClientOutput): Date | null {
		return client.createdAt || null;
	}

	/**
	 * Разрешение поля responsibleAssignedDate - дата назначения ответственного
	 *
	 * @description ResolveField для получения даты, когда менеджер стал ответственным за клиента.
	 * Находит первую запись в ClientHistoryEntity где responsible_id совпадает с текущим responsibleId клиента.
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<Date | null> - Дата назначения ответственного или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     responsibleAssignedDate
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Date, { nullable: true })
	async responsibleAssignedDate(@Parent() client: ClientOutput): Promise<Date | null> {
		return this.clientResponsibleAssignedDateDataLoader
			.responsibleAssignedDate()
			.load(client.id);
	}

	/**
	 * Разрешение поля purchaseFrequency - периодичность покупок по месяцам
	 *
	 * @description ResolveField для получения периодичности покупок: количество месяцев с продажами за последний год (12 месяцев).
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns Promise<number | null> - Количество месяцев с продажами за год (0..12); без отгрузок в окне — **0**
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     purchaseFrequency
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Int, { nullable: true })
	async purchaseFrequency(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientPurchaseFrequencyDataLoader.purchaseFrequency().load(client.id);
	}

	/**
	 * Разрешение поля hitManagerPercent — процент пробоев (hit с text) по клиенту, совершённых менеджером за последние 90 дней
	 *
	 * @description Считаются все hit аккаунтов клиента за последние 90 дней с text IS NOT NULL;
	 * из них — с manager_id IS NOT NULL. Возвращается доля в процентах (0–100) или null при отсутствии пробоев.
	 *
	 * @param client - Parent объект типа ClientOutput
	 * @returns Promise<number | null> - Процент (0–100) или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients { id hitManagerPercent }
	 * }
	 * ```
	 */
	@ResolveField(() => Number, { nullable: true })
	async hitManagerPercent(@Parent() client: ClientOutput): Promise<number | null> {
		return this.clientHitManagerPercentDataLoader.hitManagerPercent().load(client.id);
	}

	/**
	 * Разрешение поля monthsSinceCreation - количество месяцев с момента создания клиента
	 *
	 * @description ResolveField для получения количества месяцев с момента создания клиента.
	 * Считает количество вхождений в месяцы (не полные месяцы), включая месяц создания и текущий месяц.
	 * Возвращает минимум из вычисленного значения и 12 (максимум 12 месяцев).
	 * Parent всегда имеет тип основной модели Output (ClientOutput).
	 *
	 * @param client - Parent объект типа ClientOutput (основная модель)
	 * @returns number - Количество месяцев с момента создания (от 1 до 12) или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   clients {
	 *     id
	 *     monthsSinceCreation
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => Int, { nullable: true })
	monthsSinceCreation(@Parent() client: ClientOutput): number | null {
		if (!client.createdAt) {
			return null;
		}

		const now = new Date();
		const createdAt = new Date(client.createdAt);

		// Считаем количество вхождений в месяцы (включая месяц создания и текущий месяц)
		// Например: ноябрь 2025 -> декабрь 2025 -> январь 2026 = 3 месяца
		const yearsDiff = now.getFullYear() - createdAt.getFullYear();
		const monthsDiff = now.getMonth() - createdAt.getMonth();
		const totalMonths = yearsDiff * 12 + monthsDiff + 1; // +1 чтобы включить оба месяца (создания и текущий)

		// Возвращаем минимум из вычисленного значения и 12
		return Math.min(12, totalMonths);
	}

	/**
	 * Перепривязка контрагента к клиенту
	 *
	 * @description Mutation для переноса контрагента к другому клиенту.
	 * Если связь уже существует, обновляет её. Если нет - создает новую.
	 * После успешной мутации очищает кэш DataLoader для обоих клиентов (старого и нового).
	 *
	 * @param contractorId - ID контрагента
	 * @param clientId - ID клиента
	 * @returns Promise<MoveContractorToClientOutput> - Результат перепривязки
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   moveContractorToClient(contractorId: 1, clientId: 2) {
	 *     id
	 *     contractorId
	 *     clientId
	 *   }
	 * }
	 * ```
	 */
	@Mutation(() => MoveContractorToClientOutput)
	async moveContractorToClient(
		@Args('contractorId', { type: () => Int }) contractorId: number,
		@Args('clientId', { type: () => Int }) clientId: number,
	): Promise<MoveContractorToClientOutput> {
		// Получаем старый clientId перед переносом (если связь существует)
		const existingLink = await this.em.findOne(
			ClientContractorEntity,
			{
				contractor: { id: contractorId },
			},
			{
				populate: ['client'],
			},
		);
		const oldClientId = existingLink?.client?.id;

		const result = await this.clientService.moveContractorToClient(contractorId, clientId);

		// Очищаем кэш DataLoader для обоих клиентов (старого и нового)
		// Это необходимо, чтобы следующие запросы получили актуальные данные
		if (oldClientId && oldClientId !== clientId) {
			this.contractorDataLoader.contractorsByClient().clear(oldClientId);
		}
		this.contractorDataLoader.contractorsByClient().clear(clientId);
		this.contractorDataLoader.contractor().clear(contractorId);

		return {
			id: result.id,
			contractorId: result.contractorId,
			clientId: result.clientId,
		};
	}

	@Mutation(() => MoveAccountToClientOutput)
	async moveAccountToClient(
		@Args('accountId', { type: () => Int }) accountId: number,
		@Args('clientId', { type: () => Int }) clientId: number,
	): Promise<MoveAccountToClientOutput> {
		const result = await this.clientService.moveAccountToClient(accountId, clientId);
		this.accountDataLoader.invalidateAfterAccountMove(accountId);
		return {
			id: result.id,
			accountId: result.accountId,
			clientId: result.clientId,
		};
	}

	@Mutation(() => MoveAddressToClientOutput)
	async moveAddressToClient(
		@Args('addressId', { type: () => Int }) addressId: number,
		@Args('clientId', { type: () => Int }) clientId: number,
	): Promise<MoveAddressToClientOutput> {
		const addressPk = String(addressId);
		const existingLink = await this.em.findOne(
			ClientAddressEntity,
			{ address: { id: addressPk } },
			{ populate: ['client'] },
		);
		const oldClientId = existingLink?.client?.id;
		const result = await this.clientService.moveAddressToClient(addressId, clientId);
		if (oldClientId && oldClientId !== clientId) {
			this.addressDataLoader.addressesByClient().clear(oldClientId);
		}
		this.addressDataLoader.addressesByClient().clear(clientId);
		return {
			id: result.id,
			addressId: result.addressId,
			clientId: result.clientId,
		};
	}

	@Mutation(() => MoveContactToClientOutput)
	async moveContactToClient(
		@Args('contactId', { type: () => Int }) contactId: number,
		@Args('clientId', { type: () => Int }) clientId: number,
	): Promise<MoveContactToClientOutput> {
		const existingLink = await this.em.findOne(
			ClientContactEntity,
			{ contact: { id: contactId } },
			{ populate: ['client'] },
		);
		const oldClientId = existingLink?.client?.id;
		const result = await this.clientService.moveContactToClient(contactId, clientId);
		if (oldClientId && oldClientId !== clientId) {
			this.contactDataLoader.contactsByClient().clear(oldClientId);
		}
		this.contactDataLoader.contactsByClient().clear(clientId);
		return {
			id: result.id,
			contactId: result.contactId,
			clientId: result.clientId,
		};
	}
}
