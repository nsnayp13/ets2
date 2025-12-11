import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { UseGuards, Logger } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { ContractorService, Contractor1cService } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { ContractorOutput } from './model/contractor.output';
import { ContractorSearchFilterInput } from './model/contractor-search-filter.input';
import { ContractorOutputMapper } from './mappers/contractor-output.mapper';
import { ContractorCreateInput } from './model/contractor-create.input';

/**
 * Contractor Resolver - Резолвер для работы с контрагентами
 *
 * @description GraphQL резолвер для управления контрагентами.
 * Поддерживает поиск контрагентов в БД и через dadata API.
 */
@Resolver(() => ContractorOutput)
@UseGuards(AuthGuard)
export class ContractorResolver {
	private readonly logger = new Logger(ContractorResolver.name);

	constructor(
		private readonly contractorService: ContractorService,
		private readonly contractor1cService: Contractor1cService,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly em: EntityManager,
	) {}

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
		description: 'Поиск контрагентов в БД и/или через dadata API',
	})
	async searchContractors(
		@Args('filter', { type: () => ContractorSearchFilterInput })
		filter: ContractorSearchFilterInput,
	): Promise<ContractorOutput[]> {
		const searchResult = await this.contractorService.search({
			searchQuery: filter.searchQuery,
			dadata: filter.dadata,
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
	@Mutation(() => ContractorOutput)
	@UseGuards(AuthGuard)
	async createContractor(@Args('input') input: ContractorCreateInput): Promise<ContractorOutput> {
		// 1. Создаем контрагента в БД
		const entity = await this.contractorService.create(input);

		// 2. Создаем партнера и контрагента в 1С через КА perehod
		try {
			// Убеждаемся, что type загружен
			await this.em.populate(entity, ['type']);

			const refKey = await this.contractor1cService.createContractorWithPartner(entity);

			// 3. Сохраняем refKey в поле uid1c
			entity.uid1c = refKey;
			await this.em.persistAndFlush(entity);
		} catch (error) {
			// Логируем ошибку, но не прерываем выполнение - контрагент уже создан в БД
			this.logger.error('Ошибка при создании контрагента в 1С:', error);
		}

		return this.contractorOutputMapper.entityToOutput(entity);
	}
}
