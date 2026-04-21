import { Query, Resolver, Args, Mutation, Int, ResolveField, Parent } from '@nestjs/graphql';
import { Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { ContractorService, StatusDebtEntity, ClientService } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { ContractorOutput } from './model/contractor.output';
import { ContractorSearchFilterInput } from './model/contractor-search-filter.input';
import { ContractorOutputMapper } from './mappers/contractor-output.mapper';
import { ContractorCreateInput } from './model/contractor-create.input';
import { ContractorUpdateInput } from './model/contractor-update.input';
import { StatusDebtOutput } from './model/status-debt.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ContractorDataLoader } from './loaders/contractor.loader';

/**
 * Contractor Resolver - Резолвер для работы с контрагентами
 *
 * @description GraphQL резолвер для управления контрагентами.
 * Поддерживает поиск контрагентов в БД и через dadata API.
 * При фильтре по accountId возвращаются только контрагенты клиента этого аккаунта.
 */
@Resolver(() => ContractorOutput)
@UseGuards(AuthGuard)
export class ContractorResolver {
	private readonly logger = new Logger(ContractorResolver.name);

	constructor(
		private readonly contractorService: ContractorService,
		private readonly clientService: ClientService,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получение контрагента по ID
	 *
	 * @description Query для получения одного контрагента по идентификатору.
	 *
	 * @param id - Идентификатор контрагента
	 * @returns Promise<ContractorOutput | null> - Output модель контрагента или null если не найден
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   contractor(id: 1) {
	 *     id
	 *     title
	 *     inn
	 *     kpp
	 *     code1c
	 *     uid1c
	 *     firstName
	 *     secondName
	 *     lastName
	 *     fullName
	 *     typeId
	 *     type {
	 *       id
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@Query(() => ContractorOutput, { nullable: true })
	async contractor(
		@Args('id', { type: () => Int }) id: number,
	): Promise<ContractorOutput | null> {
		try {
			const entity = await this.contractorService.findOne({ id });
			return this.contractorOutputMapper.entityToOutput(entity);
		} catch (error) {
			if (error instanceof NotFoundException) {
				return null;
			}
			throw error;
		}
	}

	/**
	 * Поиск контрагентов
	 *
	 * @description Ищет контрагентов сначала в БД по ИНН и названию.
	 * Если ничего не найдено и включен флаг dadata, делает запрос в dadata API.
	 *
	 * @param filter - Фильтр поиска (searchQuery, dadata)
	 * @returns Массив контрагентов из БД и/или dadata
	 */
	@Query(() => [ContractorOutput], {
		name: 'searchContractors',
		description:
			'Поиск контрагентов в БД и/или через dadata API. При accountId — только контрагенты клиента этого аккаунта.',
	})
	async searchContractors(
		@Args('filter', { type: () => ContractorSearchFilterInput })
		filter: ContractorSearchFilterInput,
	): Promise<ContractorOutput[]> {
		// Фильтр по аккаунту: контрагенты клиента этого аккаунта
		if (filter.accountId != null) {
			const client = await this.clientDataLoader.clientByAccount().load(filter.accountId);
			if (!client?.id) {
				return [];
			}
			const contractors = await this.contractorDataLoader
				.contractorsByClient()
				.load(client.id);
			let list = contractors.map(entity =>
				this.contractorOutputMapper.entityToOutput(entity),
			);
			// Опциональная фильтрация по поисковому запросу (название/ИНН)
			if (filter.searchQuery?.trim()) {
				const q = filter.searchQuery.trim().toLowerCase();
				list = list.filter(
					c =>
						(c.title?.toLowerCase().includes(q) ?? false) ||
						(c.inn?.includes(q) ?? false) ||
						(c.fullName?.toLowerCase().includes(q) ?? false),
				);
			}
			if (filter.limit != null && filter.limit > 0) {
				list = list.slice(0, filter.limit);
			}
			return list;
		}

		const searchResult = await this.contractorService.search({
			searchQuery: filter.searchQuery,
			dadata: filter.dadata,
			limit: filter.limit,
		});

		const dbResults = searchResult.dbContractors.map(contractor =>
			this.contractorOutputMapper.entityToOutput(contractor),
		);

		const dadataResults = searchResult.dadataContractors.map(dadataData =>
			this.contractorOutputMapper.dadataToOutput(dadataData),
		);

		return [...dbResults, ...dadataResults];
	}

	/**
	 * Создание нового контрагента
	 *
	 * @description Mutation для создания контрагента. После создания контрагента
	 * создает партнера и контрагента в 1С через КА perehod и сохраняет refKey в поле uid1c.
	 *
	 * @param input - Input модель ContractorCreateInput с валидаторами
	 * @returns Promise<ContractorOutput> - Output модель созданного контрагента
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   createContractor(input: {
	 *     title: "ООО Рога и Копыта"
	 *     typeId: 1
	 *     inn: "1234567890"
	 *     kpp: "123456789"
	 *   }) {
	 *     id
	 *     title
	 *     uid1c
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => StatusDebtOutput, { nullable: true })
	async statusDebt(@Parent() contractor: ContractorOutput): Promise<StatusDebtOutput | null> {
		const id = contractor.statusDebtId;
		if (id == null) return null;
		const entity = await this.em.findOne(StatusDebtEntity, id);
		return entity ? this.contractorOutputMapper.statusDebtEntityToOutput(entity) : null;
	}

	@Mutation(() => ContractorOutput)
	async createContractor(@Args('input') input: ContractorCreateInput): Promise<ContractorOutput> {
		try {
			const { clientId, ...createInput } = input;
			const entity = await this.contractorService.createWith1c(createInput);
			if (clientId != null) {
				await this.clientService.moveContractorToClient(entity.id, clientId);
			}
			return this.contractorOutputMapper.entityToOutput(entity);
		} catch (error) {
			// Ошибки уже обработаны на уровнях Service и 1C Service с указанием этапа
			// Пробрасываем как есть для сохранения контекста ошибки
			if (error instanceof BadRequestException || error instanceof NotFoundException) {
				// Ошибки валидации и бизнес-логики пробрасываем как есть
				this.logger.warn(`Ошибка при создании контрагента: ${error.message}`);
				throw error;
			}
			// Неожиданные ошибки логируем детально и оборачиваем
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error('Неожиданная ошибка при создании контрагента:', error);
			throw new BadRequestException(`Ошибка при создании контрагента: ${errorMessage}`);
		}
	}

	@Mutation(() => ContractorOutput)
	async updateContractor(@Args('input') input: ContractorUpdateInput): Promise<ContractorOutput> {
		try {
			const entity = await this.contractorService.update(input);
			return this.contractorOutputMapper.entityToOutput(entity);
		} catch (error) {
			if (error instanceof BadRequestException || error instanceof NotFoundException) {
				this.logger.warn(`Ошибка при обновлении контрагента: ${error.message}`);
				throw error;
			}
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error('Неожиданная ошибка при обновлении контрагента:', error);
			throw new BadRequestException(`Ошибка при обновлении контрагента: ${errorMessage}`);
		}
	}
}
